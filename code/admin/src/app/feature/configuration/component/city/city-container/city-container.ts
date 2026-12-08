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
import { CityService } from '../../../service/city';
import { Action } from '../../../../../core/model/action';
import { ModeType } from '../../../../../core/model/crud-mode';
import { ConfirmService } from '../../../../../pattern/confirm/service/confirm';
import { ImportExport } from '../../../../../pattern/export/component/import-export/import-export';
import {
  ImportExportData,
  ImportExportResult,
} from '../../../../../pattern/export/model/import-export.model';
import { CityActionEvent, CityView, CityFormValue, CityRequest } from '../../../model/city.model';
import {
  hierarchicalImportExportData,
  HierarchicalSpreadsheetRow,
  localImportConfirmationMessage,
} from '../../configuration-import-export';
import { CityActionBar } from '../city-action-bar/city-action-bar';
import { CityFormDrawer } from '../city-form-drawer/city-form-drawer';
import { CityInfoDrawer } from '../city-info-drawer/city-info-drawer';
import { CityList } from '../city-list/city-list';

@Component({
  imports: [CityActionBar, NzDividerComponent, CityList, CityFormDrawer, CityInfoDrawer],
  selector: 'app-city-container',
  templateUrl: './city-container.html',
})
export class CityContainer {
  cityListRef = viewChild(CityList);
  newDrawerOpen = signal(false);
  infoDrawerOpen = signal(false);

  cityAction = signal<CityActionEvent | null>(null);

  selectedCities = signal<CityView[]>([]);
  selectedCity = signal<CityFormValue | undefined>(undefined);
  readonly importedCities = signal<HierarchicalSpreadsheetRow[]>([]);
  readonly importExportOpen = signal(false);

  protected readonly ModeType = ModeType;
  request: Partial<CityRequest> = {};

  private readonly confirmService = inject(ConfirmService);
  private readonly modalService = inject(NzModalService);
  private readonly messageService = inject(NzMessageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly cityService = inject(CityService);
  private readonly session = inject(SessionService);
  private readonly cityFileTitle =
    viewChild.required<TemplateRef<Record<string, never>>>('cityFileTitle');
  private activeImportExport?: NzModalRef<
    ImportExport<HierarchicalSpreadsheetRow>,
    ImportExportResult<HierarchicalSpreadsheetRow>
  >;

  constructor() {
    this.destroyRef.onDestroy(() => this.activeImportExport?.destroy());
    this.session.contextChanged$.pipe(takeUntilDestroyed()).subscribe(() => { this.newDrawerOpen.set(false); this.infoDrawerOpen.set(false); this.selectedCity.set(undefined); this.cityAction.set(null); this.selectedCities.set([]); });
  }

  openImportExport(event: MouseEvent): void {
    const trigger = event.currentTarget;
    if (!(trigger instanceof HTMLButtonElement)) return;
    if (this.importExportOpen() || this.cityListRef()?.loading()) return;
    const modal = this.modalService.create<
      ImportExport<HierarchicalSpreadsheetRow>,
      ImportExportData<HierarchicalSpreadsheetRow>,
      ImportExportResult<HierarchicalSpreadsheetRow>
    >({
      nzTitle: this.cityFileTitle(),
      nzContent: ImportExport,
      nzData: hierarchicalImportExportData('city', this.cityListRef()?.data() ?? []),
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
      if (this.destroyRef.destroyed) return;
      afterNextRender(
        {
          write: () => {
            if (trigger.isConnected && !trigger.disabled) trigger.focus({ preventScroll: true });
          },
        },
        { injector: this.injector },
      );
      if (result?.action === 'import') {
        this.importedCities.set(result.result.data);
        this.messageService.info(
          localImportConfirmationMessage(result.result.data.length, 'شهرها'),
          { nzDuration: 6000 },
        );
      }
    });
  }

  onCityAction($event: CityActionEvent) {
    const permission = $event.action === 'view' ? 'read' : $event.action === 'edit' ? 'update' : 'delete';
    if (!this.session.hasPermission(`cities.${permission}`)) return;
    if ($event.action === 'view' || $event.action === 'edit') {
      this.cityService.get($event.city.id).pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef)).subscribe({
        next: city => { this.cityAction.set({ ...$event, city }); this.selectedCity.set(city); if ($event.action === 'edit') this.newDrawerOpen.set(true); else this.infoDrawerOpen.set(true); },
        error: (error: unknown) => this.messageService.error(mapApiError(error).message),
      });
      return;
    }
    this.cityAction.set($event);
    switch ($event.action) {
      case 'delete': {
        this.confirmService
          .confirm({
            title: 'حذف شهر',
            message: `آیا از حذف شهر "${$event.city.name}" اطمینان دارید؟`,
            variant: 'danger',
          })
          .pipe(filter(Boolean), takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef))
          .subscribe(() => {
            this.cityListRef()?.delete($event.city);
          });
        break;
      }
    }
  }

  onSelection(selected: CityView[]) {
    this.selectedCities.set(selected);
  }

  onNewCity(): void {
    if (!this.session.hasPermission('cities.create')) return;
    this.selectedCity.set(undefined);
    this.cityAction.set(null);
    this.newDrawerOpen.set(true);
  }

  filter($event: Partial<CityRequest>): void {
    this.request = {
      ...this.request,
      ...$event,
    };
  }

  onUpsert(action: Action): void {
    this.cityListRef()?.refreshList(action);
  }

  onClearAll(): void {
    this.selectedCities.set([]);
    this.cityListRef()?.clearAllSelected();
  }
}
