import {
  afterNextRender,
  Component,
  DestroyRef,
  inject,
  Injector,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NzDividerComponent } from 'ng-zorro-antd/divider';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { filter, takeUntil } from 'rxjs';
import { mapApiError } from '../../../../../core/api/api-error';
import { SessionService } from '../../../../../core/service/session.service';
import { FieldService } from '../../../service/field';
import { Action } from '../../../../../core/model/action';
import { ModeType } from '../../../../../core/model/crud-mode';
import { ConfirmService } from '../../../../../pattern/confirm/service/confirm';
import { ImportExport } from '../../../../../pattern/export/component/import-export/import-export';
import {
  ImportExportData,
  ImportExportResult,
} from '../../../../../pattern/export/model/import-export.model';
import {
  FieldActionEvent,
  FieldView,
  FieldFormValue,
  FieldRequest,
} from '../../../model/field.model';
import {
  hierarchicalImportExportData,
  HierarchicalSpreadsheetRow,
  localImportConfirmationMessage,
} from '../../configuration-import-export';
import { FieldActionBar } from '../field-action-bar/field-action-bar';
import { FieldFormDrawer } from '../field-form-drawer/field-form-drawer';
import { FieldInfoDrawer } from '../field-info-drawer/field-info-drawer';
import { FieldList } from '../field-list/field-list';

@Component({
  imports: [FieldActionBar, NzDividerComponent, FieldList, FieldFormDrawer, FieldInfoDrawer],
  selector: 'app-field-container',
  templateUrl: './field-container.html',
})
export class FieldContainer {
  fieldListRef = viewChild(FieldList);
  newDrawerOpen = signal(false);
  infoDrawerOpen = signal(false);

  fieldAction = signal<FieldActionEvent | null>(null);

  selectedFields = signal<FieldView[]>([]);
  selectedField = signal<FieldFormValue | undefined>(undefined);
  readonly importedFields = signal<HierarchicalSpreadsheetRow[]>([]);
  readonly importExportOpen = signal(false);

  protected readonly ModeType = ModeType;
  request: Partial<FieldRequest> = {};

  private readonly confirmService = inject(ConfirmService);
  private readonly modalService = inject(NzModalService);
  private readonly messageService = inject(NzMessageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly service = inject(FieldService);
  private readonly session = inject(SessionService);
  private readonly fileTitle =
    viewChild.required<TemplateRef<Record<string, never>>>('fieldFileTitle');
  private activeImportExport?: NzModalRef<
    ImportExport<HierarchicalSpreadsheetRow>,
    ImportExportResult<HierarchicalSpreadsheetRow>
  >;

  constructor() {
    this.destroyRef.onDestroy(() => this.activeImportExport?.destroy());
    this.session.contextChanged$.pipe(takeUntilDestroyed()).subscribe(() => { this.newDrawerOpen.set(false); this.infoDrawerOpen.set(false); this.selectedField.set(undefined); this.fieldAction.set(null); this.selectedFields.set([]); });
  }

  openImportExport(event: MouseEvent): void {
    const trigger = event.currentTarget;
    if (!(trigger instanceof HTMLButtonElement)) return;
    if (this.importExportOpen() || this.fieldListRef()?.loading()) return;
    const modal = this.modalService.create<
      ImportExport<HierarchicalSpreadsheetRow>,
      ImportExportData<HierarchicalSpreadsheetRow>,
      ImportExportResult<HierarchicalSpreadsheetRow>
    >({
      nzTitle: this.fileTitle(),
      nzContent: ImportExport,
      nzData: hierarchicalImportExportData('field', this.fieldListRef()?.data() ?? []),
      nzDirection: 'rtl',
      nzFooter: null,
      nzWidth: 'min(720px, calc(100vw - 32px))',
      nzCentered: true,
    });
    this.activeImportExport = modal;
    this.importExportOpen.set(true);
    modal.afterClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result) => {
      this.activeImportExport = undefined;
      this.importExportOpen.set(false);
      afterNextRender(
        {
          write: () => {
            if (trigger.isConnected && !trigger.disabled) trigger.focus({ preventScroll: true });
          },
        },
        { injector: this.injector },
      );
      if (result?.action === 'import') {
        this.importedFields.set(result.result.data);
        this.messageService.info(
          localImportConfirmationMessage(result.result.data.length, 'رشته‌ها'),
          { nzDuration: 6000 },
        );
      }
    });
  }

  onFieldAction($event: FieldActionEvent) {
    const permission = $event.action === 'view' ? 'read' : $event.action === 'edit' ? 'update' : 'delete';
    if (!this.session.hasPermission(`fields.${permission}`)) return;
    if ($event.action === 'view' || $event.action === 'edit') {
      this.service.get($event.field.id).pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef)).subscribe({
        next: field => { this.fieldAction.set({ ...$event, field }); this.selectedField.set(field); if ($event.action === 'edit') this.newDrawerOpen.set(true); else this.infoDrawerOpen.set(true); },
        error: (error: unknown) => this.messageService.error(mapApiError(error).message),
      });
      return;
    }
    this.fieldAction.set($event);
    switch ($event.action) {
      case 'delete': {
        this.confirmService
          .confirm({
            title: 'حذف رشته',
            message: `آیا از حذف رشته "${$event.field.name}" اطمینان دارید؟`,
            variant: 'danger',
          })
          .pipe(filter(Boolean), takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef))
          .subscribe(() => {
            this.fieldListRef()?.delete($event.field);
          });
        break;
      }
    }
  }

  onSelection(selected: FieldView[]) {
    this.selectedFields.set(selected);
  }

  onNewField(): void {
    if (!this.session.hasPermission('fields.create')) return;
    this.selectedField.set(undefined);
    this.fieldAction.set(null);
    this.newDrawerOpen.set(true);
  }

  filter($event: Partial<FieldRequest>): void {
    this.request = {
      ...this.request,
      ...$event,
    };
  }

  onUpsert(action: Action): void {
    this.fieldListRef()?.refreshList(action);
  }

  onClearAll(): void {
    this.selectedFields.set([]);
    this.fieldListRef()?.clearAllSelected();
  }
}
