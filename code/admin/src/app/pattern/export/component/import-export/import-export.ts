import {
  afterNextRender,
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  ErrorHandler,
  inject,
  Renderer2,
  signal,
  viewChild,
} from '@angular/core';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NZ_MODAL_DATA, NzModalFooterDirective, NzModalRef } from 'ng-zorro-antd/modal';
import { NzProgressComponent } from 'ng-zorro-antd/progress';
import { NzSpinComponent } from 'ng-zorro-antd/spin';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzUploadComponent, NzUploadFile } from 'ng-zorro-antd/upload';
import { ImportExportData, ImportExportResult } from '../../model/import-export.model';
import {
  ExcelColumn,
  ExcelImportError,
  ExcelImportResult,
  ExcelService,
} from '../../service/export';

let nextId = 0;

@Component({
  imports: [
    NzButtonComponent,
    NzModalFooterDirective,
    NzUploadComponent,
    NzProgressComponent,
    NzSpinComponent,
    NzTableModule,
  ],
  selector: 'app-import-export',
  templateUrl: './import-export.html',
  host: { class: 'block text-start', dir: 'rtl', lang: 'fa' },
})
export class ImportExport<T = Record<string, unknown>> {
  protected readonly fileId = `import-export-file-${nextId++}`;
  protected readonly data = inject<ImportExportData<T>>(NZ_MODAL_DATA);
  private readonly modal = inject<NzModalRef<ImportExport<T>, ImportExportResult<T>>>(NzModalRef);
  private readonly excel = inject(ExcelService);
  private readonly errorHandler = inject(ErrorHandler);
  private readonly uploadElement = viewChild(NzUploadComponent, { read: ElementRef<HTMLElement> });
  private readonly filePicker = viewChild('filePicker', {
    read: ElementRef<HTMLButtonElement>,
  });
  private readonly previewElement = viewChild('previewTable', { read: ElementRef<HTMLElement> });
  private readonly previewHeading = viewChild<ElementRef<HTMLHeadingElement>>('previewHeading');
  protected readonly previewWidth = `${Math.max(this.data.columns.length * 160, 320)}px`;

  protected readonly action = signal<'import' | 'export'>('import');
  protected readonly file = signal<File | null>(null);
  protected readonly busy = signal(false);
  protected readonly readPercent = signal<number | null>(null);
  protected readonly error = signal('');
  protected readonly rowErrors = signal<ExcelImportError[]>([]);
  protected readonly visibleErrors = computed(() => this.rowErrors().slice(0, 20));
  protected readonly pendingImport = signal<ExcelImportResult<T> | null>(null);
  protected readonly previewPageIndex = signal(1);
  protected readonly previewPageSize = 5;
  protected readonly previewPageCount = computed(() =>
    Math.ceil((this.pendingImport()?.data.length ?? 0) / this.previewPageSize),
  );
  protected readonly primaryActionLabel = computed(() =>
    this.action() === 'export'
      ? 'دریافت خروجی'
      : this.pendingImport()
        ? 'درون ریزی'
        : 'ورود اطلاعات',
  );
  private readonly previewDateFormatter = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' });
  protected readonly rowCount = this.data.rows?.length ?? 0;
  protected readonly maxFileSizeMb = this.data.importOptions?.maxFileSizeMb ?? 10;
  protected readonly canSubmit = computed(
    () =>
      !this.busy() &&
      this.data.columns.length > 0 &&
      (this.action() === 'import' ? this.file() !== null : this.rowCount > 0),
  );

  constructor() {
    const config = this.modal.getConfig();
    this.modal.updateConfig({
      nzDirection: 'rtl',
      nzWrapClassName: [config.nzWrapClassName, 'customized-modal'].filter(Boolean).join(' '),
      // The app also loads unlayered modal styles; use the supported overlay API here.
      nzStyle: { ...config.nzStyle, textAlign: 'start' },
    });
    const renderer = inject(Renderer2);
    const title = config.nzTitle;
    const dialog = this.modal.getElement();
    renderer.setAttribute(
      dialog,
      'aria-label',
      typeof title === 'string' && title.trim() ? title : 'ورود و خروج اطلاعات',
    );
    renderer.setAttribute(dialog, 'aria-modal', 'true');
    afterNextRender(() => {
      // ModalOptions has no labelling input. Scope the visible title to this modal's public element.
      const heading = dialog.querySelector('.ant-modal-header h2');
      if (heading) {
        const titleId = `${this.fileId}-title`;
        renderer.setAttribute(heading, 'id', titleId);
        renderer.setAttribute(dialog, 'aria-labelledby', titleId);
        renderer.removeAttribute(dialog, 'aria-label');
      }
    });
    afterRenderEffect(() => {
      // NG-ZORRO makes its wrapper a second button. The projected native button owns focus/ARIA.
      const wrapper = this.uploadElement()?.nativeElement.querySelector('[nz-upload-btn]');
      if (wrapper) {
        renderer.removeAttribute(wrapper, 'role');
        renderer.setAttribute(wrapper, 'tabindex', '-1');
      }
      // Make NG-ZORRO's actual scroll container reachable by keyboard as well as touch.
      const preview = this.previewElement()?.nativeElement.querySelector(
        '.ant-table-content, .ant-table-body',
      );
      if (preview) {
        renderer.setAttribute(preview, 'tabindex', '0');
        renderer.setAttribute(preview, 'role', 'region');
        renderer.setAttribute(preview, 'aria-label', 'جدول پیش‌نمایش اطلاعات');
        renderer.setAttribute(preview, 'aria-describedby', this.fileId + '-preview-help');
        renderer.addClass(preview, 'import-export-preview-scroll');
      }
      const pageInput = this.previewElement()?.nativeElement.querySelector(
        '.ant-pagination-simple-pager input',
      );
      if (pageInput) renderer.setAttribute(pageInput, 'aria-label', 'شماره صفحه پیش‌نمایش');
    });
    afterRenderEffect(() => {
      const heading = this.previewHeading()?.nativeElement;
      if (heading) {
        // Run only when a new preview heading is rendered, never on pagination changes.
        heading.scrollIntoView({ block: 'start', inline: 'nearest' });
        heading.focus({ preventScroll: true });
      }
    });
  }

  protected choose(action: 'import' | 'export'): void {
    if (this.busy()) return;
    this.action.set(action);
    this.file.set(null);
    this.clearPreview();
    this.readPercent.set(null);
    this.clearErrors();
  }

  protected readonly beforeUpload = (upload: NzUploadFile): false => {
    // NG-ZORRO passes the native File here; never start its default HTTP request.
    if (this.busy()) return false;
    const file = upload instanceof File ? upload : upload.originFileObj;
    this.clearErrors();
    this.file.set(null);
    this.clearPreview();
    this.readPercent.set(null);
    if (!file) return false;

    if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
      this.error.set('فرمت فایل مجاز نیست. فایل اکسل یا CSV انتخاب کنید.');
      return false;
    }
    if (file.size > this.maxFileSizeMb * 1024 * 1024) {
      this.error.set(`حجم فایل نباید بیشتر از ${this.maxFileSizeMb} مگابایت باشد.`);
      return false;
    }
    this.file.set(file);
    return false;
  };

  protected removeFile(): void {
    if (this.busy()) return;
    this.file.set(null);
    this.clearPreview();
    this.readPercent.set(null);
    this.clearErrors();
    this.filePicker()?.nativeElement.focus();
  }

  protected cancel(): void {
    if (!this.busy()) this.modal.close();
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.canSubmit()) return;

    const config = this.modal.getConfig();
    const closeOptions = {
      nzClosable: config.nzClosable,
      nzMaskClosable: config.nzMaskClosable,
      nzKeyboard: config.nzKeyboard,
    };
    this.busy.set(true);
    this.readPercent.set(null);
    this.clearErrors();
    this.modal.updateConfig({ nzClosable: false, nzMaskClosable: false, nzKeyboard: false });

    let closing = false;
    try {
      if (this.action() === 'export') {
        await this.excel.exportToExcel(this.data.rows ?? [], this.data.columns, {
          rtl: true,
          ...this.data.exportOptions,
        });
        closing = true;
        this.modal.close({ action: 'export' });
        return;
      }

      const pending = this.pendingImport();
      if (pending) {
        closing = true;
        this.modal.close({ action: 'import', result: pending });
        return;
      }

      this.clearPreview();
      const file = this.file();
      if (!file) return;
      const result = await this.excel.importFromExcel(
        file,
        this.data.columns,
        this.data.importOptions,
        (percent) => this.readPercent.set(percent),
      );
      if (result.missingColumns.length) {
        this.error.set(`ستون‌های زیر در فایل پیدا نشد: ${result.missingColumns.join('، ')}`);
      } else if (result.errors.length) {
        this.error.set('فایل دارای خطا است. موارد زیر را اصلاح کرده و دوباره تلاش کنید.');
        this.rowErrors.set(result.errors);
      } else if (!result.data.length) {
        this.error.set('فایل انتخاب‌شده هیچ ردیف اطلاعاتی ندارد.');
      } else {
        this.pendingImport.set(result);
      }
    } catch {
      this.error.set(
        this.action() === 'import'
          ? 'خواندن فایل انجام نشد. فرمت فایل، نام برگه و تعداد ردیف‌ها را بررسی کرده و دوباره تلاش کنید.'
          : 'دریافت خروجی انجام نشد. دوباره تلاش کنید.',
      );
      // Callback exceptions can include cell values; do not send workbook contents to logs.
      this.errorHandler.handleError(new Error(`ImportExport: ${this.action()} failed`));
    } finally {
      // Keep submissions locked during NG-ZORRO's successful close animation.
      if (!closing) {
        this.busy.set(false);
        this.readPercent.set(null);
      }
      this.modal.updateConfig(closeOptions);
    }
  }

  protected previewValue(row: T, column: ExcelColumn<T>): string {
    let value: unknown = row;
    for (const part of column.key.split('.')) {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) return '—';
      // Read own data properties only, without invoking getters or other callbacks.
      value = Object.getOwnPropertyDescriptor(value, part)?.value;
    }

    if (column.previewFn) return column.previewFn(value, row);
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '—';
    if (typeof value === 'boolean') return value ? 'بله' : 'خیر';
    if (value instanceof Date && Number.isFinite(value.getTime())) {
      return this.previewDateFormatter.format(value);
    }
    return '—';
  }

  protected preventPreviewSubmit(event: Event): void {
    // Simple pagination handles Enter itself, but does not prevent implicit form submission.
    if (event.target instanceof HTMLInputElement) event.preventDefault();
  }

  protected errorMessage(error: ExcelImportError): string {
    if (error.message === 'Required value is missing') return 'وارد کردن مقدار الزامی است.';
    if (error.message.endsWith('is not a valid number')) return 'مقدار باید یک عدد معتبر باشد.';
    if (error.message.endsWith('is not a valid yes/no value')) return 'مقدار باید بله یا خیر باشد.';
    if (error.message.endsWith('is not a valid date')) return 'تاریخ واردشده معتبر نیست.';
    // Only show configured guidance, since callback exception text may contain workbook data.
    return (
      this.data.columns.find((column) => column.header === error.column)?.importErrorMessage ??
      'مقدار این سلول معتبر نیست.'
    );
  }

  private clearPreview(): void {
    this.pendingImport.set(null);
    this.previewPageIndex.set(1);
  }

  private clearErrors(): void {
    this.error.set('');
    this.rowErrors.set([]);
  }
}
