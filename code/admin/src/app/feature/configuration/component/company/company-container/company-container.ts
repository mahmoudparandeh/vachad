import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ErrorHandler,
  inject,
  Injector,
  OnInit,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { defer, filter, finalize, switchMap, takeUntil, tap } from 'rxjs';
import { SessionService } from '../../../../../core/service/session.service';
import { mapApiError } from '../../../../../core/api/api-error';
import { ModeType } from '../../../../../core/model/crud-mode';
import { ConfirmService } from '../../../../../pattern/confirm/service/confirm';
import { ImportExport } from '../../../../../pattern/export/component/import-export/import-export';
import { Option } from '../../../../../pattern/filter/models/filter.interface';
import {
  ImportExportData,
  ImportExportResult,
} from '../../../../../pattern/export/model/import-export.model';
import {
  CompanyActionEvent,
  CompanyColumnView,
  CompanyView,
  CompanyFormValue,
  CompanyRequest,
} from '../../../model/company.model';
import { CompanyService } from '../../../service/company';
import { CompanyStore } from '../../../store/company.store';
import {
  CompanySpreadsheetRow,
  hierarchicalImportExportData,
  localImportConfirmationMessage,
} from '../../configuration-import-export';
import { CompanyActionBar } from '../company-action-bar/company-action-bar';
import { CompanyBoard } from '../company-board/company-board';
import { CompanyFormDrawer } from '../company-form-drawer/company-form-drawer';
import { CompanyInfoDrawer } from '../company-info-drawer/company-info-drawer';

@Component({
  imports: [NzDividerModule, CompanyActionBar, CompanyBoard, CompanyFormDrawer, CompanyInfoDrawer],
  selector: 'app-company-container',
  templateUrl: './company-container.html',
})
export class CompanyContainer implements OnInit {
  companyBoardRef = viewChild(CompanyBoard);
  newDrawerOpen = signal(false);
  infoDrawerOpen = signal(false);

  companyAction = signal<CompanyActionEvent | null>(null);

  selectedCompanies = signal<CompanyView[]>([]);
  selectedCompany = signal<CompanyFormValue | undefined>(undefined);
  readonly importedCompanies = signal<CompanySpreadsheetRow[]>([]);
  readonly importExportOpen = signal(false);

  protected readonly ModeType = ModeType;

  request: CompanyRequest = {
    limit: 20,
    page: 1,
  };
  storeId = 'configuration';

  private readonly messageService = inject(NzMessageService);
  private readonly confirmService = inject(ConfirmService);
  private readonly companyService = inject(CompanyService);
  private readonly companyStore = inject(CompanyStore);
  private readonly modalService = inject(NzModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly errors = inject(ErrorHandler);
  private readonly deleting = signal(false);
  private readonly injector = inject(Injector);
  private readonly session = inject(SessionService);
  private readonly companyFileTitle =
    viewChild.required<TemplateRef<Record<string, never>>>('companyFileTitle');
  private activeImportExport?: NzModalRef<
    ImportExport<CompanySpreadsheetRow>,
    ImportExportResult<CompanySpreadsheetRow>
  >;

  readonly companiesLoading = this.companyStore.isListLoading(this.storeId);
  readonly listError = this.companyStore.selectListError(this.storeId);
  private readonly employerOptionsData = this.companyStore.selectCatalogData(this.storeId);
  readonly employerOptionsLoading = computed(
    () => !this.employerOptionsData() && this.companiesLoading(),
  );

  readonly flatCompanies = computed<CompanyView[]>(() => {
    const data = this.employerOptionsData();
    if (!data) return [];

    return Array.from(
      new Map(Object.values(data).flat().map((company) => [company.id, company])).values(),
    );
  });

  readonly employerOptions = computed<Option[]>(() => {
    const companies = this.flatCompanies();
    const nameCounts = new Map<string, number>();

    companies.forEach((company) => {
      nameCounts.set(company.name, (nameCounts.get(company.name) ?? 0) + 1);
    });

    return [...companies]
      .sort((left, right) => left.name.localeCompare(right.name, 'fa'))
      .map((company) => ({
        value: company.id,
        label:
          nameCounts.get(company.name) === 1
            ? company.name
            : `${company.name} (شناسه ${company.id})`,
      }));
  });

  columns = computed(() => {
    const data = this.companyStore.selectListData(this.storeId)();
    return data
      ? ([
          {
            id: 1,
            title: 'سطح 1',
            total: data[1]?.length ?? 0,
            companies: data[1] ?? [],
          },
          {
            id: 2,
            title: 'سطح 2',
            total: data[2]?.length ?? 0,
            companies: data[2] ?? [],
          },
          {
            id: 3,
            title: 'سطح 3',
            total: data[3]?.length ?? 0,
            companies: data[3] ?? [],
          },
          {
            id: 4,
            title: 'سطح 4',
            total: data[4]?.length ?? 0,
            companies: data[4] ?? [],
          },
        ] as CompanyColumnView[])
      : [];
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.activeImportExport?.destroy());
    this.session.contextChanged$.pipe(takeUntilDestroyed()).subscribe(() => { this.newDrawerOpen.set(false); this.infoDrawerOpen.set(false); this.selectedCompany.set(undefined); this.companyAction.set(null); this.selectedCompanies.set([]); });
  }

  openImportExport(event: MouseEvent): void {
    const trigger = event.currentTarget;
    if (!(trigger instanceof HTMLButtonElement)) return;
    if (this.importExportOpen() || this.companiesLoading()) return;
    const data = this.companyStore.selectListData(this.storeId)();
    const companies = [
      ...(data?.[1] ?? []),
      ...(data?.[2] ?? []),
      ...(data?.[3] ?? []),
      ...(data?.[4] ?? []),
    ];
    const modal = this.modalService.create<
      ImportExport<CompanySpreadsheetRow>,
      ImportExportData<CompanySpreadsheetRow>,
      ImportExportResult<CompanySpreadsheetRow>
    >({
      nzTitle: this.companyFileTitle(),
      nzContent: ImportExport,
      nzData: hierarchicalImportExportData('company', companies),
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
        this.importedCompanies.set(result.result.data);
        this.messageService.info(
          localImportConfirmationMessage(result.result.data.length, 'شرکت‌ها'),
          { nzDuration: 6000 },
        );
      }
    });
  }

  ngOnInit(): void {
    this.getData();
  }

  onCompanySaved(company: CompanyView): void {
    this.companyStore.upsertCatalogItem(this.storeId, company);
    this.getData();
  }

  getData(): void {
    this.companyStore.loadList({ storeId: this.storeId, params: this.request });
  }

  filter($event: Partial<CompanyRequest>): void {
    this.request = {
      ...this.request,
      ...$event,
    };
    this.getData();
  }

  onCompanyAction($event: CompanyActionEvent) {
    const permission = $event.action === 'view' ? 'read' : $event.action === 'edit' ? 'update' : 'delete';
    if (!this.session.hasPermission(`companies.${permission}`)) return;
    if ($event.action === 'view' || $event.action === 'edit') {
      this.companyService.get($event.company.id).pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef)).subscribe({
        next: company => { this.companyAction.set({ ...$event, company }); this.selectedCompany.set(company); if ($event.action === 'edit') this.newDrawerOpen.set(true); else this.infoDrawerOpen.set(true); },
        error: (error: unknown) => this.messageService.error(mapApiError(error).message),
      });
      return;
    }
    this.companyAction.set($event);
    switch ($event.action) {
      case 'delete': {
        if (this.deleting()) return;
        this.confirmService
          .confirm({
            title: 'حذف شرکت',
            message: `آیا از حذف شرکت "${$event.company.name}" اطمینان دارید؟`,
            variant: 'danger',
          })
          .pipe(
            filter(Boolean),
            tap(() => this.deleting.set(true)),
            switchMap(() => defer(() => this.companyService.delete($event.company.id))),
            takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef),
            finalize(() => this.deleting.set(false)),
          )
          .subscribe({
            next: () => {
              this.messageService.success('شرکت باموفقیت حذف شد.');
              this.companyStore.removeCatalogItem(this.storeId, $event.company.id);
              this.getData();
            },
            error: (error: unknown) => this.errors.handleError(error),
          });
        break;
      }
    }
  }

  onSelection(selected: CompanyView[]) {
    this.selectedCompanies.set(selected);
  }

  onNewCompany(): void {
    if (!this.session.hasPermission('companies.create')) return;
    this.selectedCompany.set(undefined);
    this.companyAction.set(null);
    this.newDrawerOpen.set(true);
  }

  onClearAll(): void {
    this.selectedCompanies.set([]);
    this.companyBoardRef()?.clearAllSelected();
  }
}
