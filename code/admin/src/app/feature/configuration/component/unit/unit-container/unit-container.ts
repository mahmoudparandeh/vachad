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
import { UnitService } from '../../../service/unit';
import { Action } from '../../../../../core/model/action';
import { ModeType } from '../../../../../core/model/crud-mode';
import { ConfirmService } from '../../../../../pattern/confirm/service/confirm';
import { ImportExport } from '../../../../../pattern/export/component/import-export/import-export';
import {
  ImportExportData,
  ImportExportResult,
} from '../../../../../pattern/export/model/import-export.model';
import { UnitActionEvent, UnitView, UnitFormValue, UnitRequest } from '../../../model/unit.model';
import {
  hierarchicalImportExportData,
  HierarchicalSpreadsheetRow,
  localImportConfirmationMessage,
} from '../../configuration-import-export';
import { UnitActionBar } from '../unit-action-bar/unit-action-bar';
import { UnitFormDrawer } from '../unit-form-drawer/unit-form-drawer';
import { UnitInfoDrawer } from '../unit-info-drawer/unit-info-drawer';
import { UnitList } from '../unit-list/unit-list';

@Component({
  imports: [UnitActionBar, NzDividerComponent, UnitFormDrawer, UnitInfoDrawer, UnitList],
  selector: 'app-unit-container',
  templateUrl: './unit-container.html',
})
export class UnitContainer {
  unitListRef = viewChild(UnitList);
  newDrawerOpen = signal(false);
  infoDrawerOpen = signal(false);

  request: Partial<UnitRequest> = {};

  unitAction = signal<UnitActionEvent | null>(null);

  selectedUnits = signal<UnitView[]>([]);
  selectedUnit = signal<UnitFormValue | undefined>(undefined);
  readonly importedUnits = signal<HierarchicalSpreadsheetRow[]>([]);
  readonly importExportOpen = signal(false);

  protected readonly ModeType = ModeType;

  private readonly confirmService = inject(ConfirmService);
  private readonly modalService = inject(NzModalService);
  private readonly messageService = inject(NzMessageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly service = inject(UnitService);
  private readonly session = inject(SessionService);
  private readonly fileTitle =
    viewChild.required<TemplateRef<Record<string, never>>>('unitFileTitle');
  private activeImportExport?: NzModalRef<
    ImportExport<HierarchicalSpreadsheetRow>,
    ImportExportResult<HierarchicalSpreadsheetRow>
  >;

  constructor() {
    this.destroyRef.onDestroy(() => this.activeImportExport?.destroy());
    this.session.contextChanged$.pipe(takeUntilDestroyed()).subscribe(() => { this.newDrawerOpen.set(false); this.infoDrawerOpen.set(false); this.selectedUnit.set(undefined); this.unitAction.set(null); this.selectedUnits.set([]); });
  }

  openImportExport(event: MouseEvent): void {
    const trigger = event.currentTarget;
    if (!(trigger instanceof HTMLButtonElement)) return;
    if (this.importExportOpen() || this.unitListRef()?.loading()) return;
    const modal = this.modalService.create<
      ImportExport<HierarchicalSpreadsheetRow>,
      ImportExportData<HierarchicalSpreadsheetRow>,
      ImportExportResult<HierarchicalSpreadsheetRow>
    >({
      nzTitle: this.fileTitle(),
      nzContent: ImportExport,
      nzData: hierarchicalImportExportData('unit', this.unitListRef()?.data() ?? []),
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
        this.importedUnits.set(result.result.data);
        this.messageService.info(
          localImportConfirmationMessage(result.result.data.length, 'واحدها'),
          { nzDuration: 6000 },
        );
      }
    });
  }

  onUnitAction($event: UnitActionEvent) {
    const permission = $event.action === 'view' ? 'read' : $event.action === 'edit' ? 'update' : 'delete';
    if (!this.session.hasPermission(`units.${permission}`)) return;
    if ($event.action === 'view' || $event.action === 'edit') {
      this.service.get($event.unit.id).pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef)).subscribe({
        next: unit => { this.unitAction.set({ ...$event, unit }); this.selectedUnit.set(unit); if ($event.action === 'edit') this.newDrawerOpen.set(true); else this.infoDrawerOpen.set(true); },
        error: (error: unknown) => this.messageService.error(mapApiError(error).message),
      });
      return;
    }
    this.unitAction.set($event);
    switch ($event.action) {
      case 'delete': {
        this.confirmService
          .confirm({
            title: 'حذف واحد',
            message: `آیا از حذف واحد "${$event.unit.name}" اطمینان دارید؟`,
            variant: 'danger',
          })
          .pipe(filter(Boolean), takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef))
          .subscribe(() => {
            this.unitListRef()?.delete($event.unit);
          });
        break;
      }
    }
  }

  onSelection(selected: UnitView[]) {
    this.selectedUnits.set(selected);
  }

  onNewUnit(): void {
    if (!this.session.hasPermission('units.create')) return;
    this.selectedUnit.set(undefined);
    this.unitAction.set(null);
    this.newDrawerOpen.set(true);
  }

  filter($event: Partial<UnitRequest>): void {
    this.request = {
      ...this.request,
      ...$event,
    };
  }

  onUpsert(action: Action): void {
    this.unitListRef()?.refreshList(action);
  }

  onClearAll(): void {
    this.selectedUnits.set([]);
    this.unitListRef()?.clearAllSelected();
  }
}
