import { Component, DestroyRef, inject, signal, TemplateRef, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NzDividerComponent } from 'ng-zorro-antd/divider';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { filter, takeUntil } from 'rxjs';
import { SessionService } from '../../../../../core/service/session.service';
import { mapApiError } from '../../../../../core/api/api-error';
import { RoleService } from '../../../service/role';
import { Action } from '../../../../../core/model/action';
import { ModeType } from '../../../../../core/model/crud-mode';
import { ConfigStore } from '../../../../../core/store/config.store';
import { ConfirmService } from '../../../../../pattern/confirm/service/confirm';
import { ImportExport } from '../../../../../pattern/export/component/import-export/import-export';
import {
  ImportExportData,
  ImportExportResult,
} from '../../../../../pattern/export/model/import-export.model';
import { RoleStatus } from '../../../model/role.enum';
import { RoleActionEvent, RoleView, RoleFormValue, RoleRequest } from '../../../model/role.model';
import {
  hierarchicalImportExportData,
  RoleSpreadsheetRow,
} from '../../configuration-import-export';
import { RoleActionBar } from '../role-action-bar/role-action-bar';
import { RoleFormDrawer } from '../role-form-drawer/role-form-drawer';
import { RoleInfoDrawer } from '../role-info-drawer/role-info-drawer';
import { RoleList } from '../role-list/role-list';

@Component({
  imports: [NzDividerComponent, RoleActionBar, RoleList, RoleFormDrawer, RoleInfoDrawer],
  selector: 'app-role-container',
  templateUrl: './role-container.html',
})
export class RoleContainer {
  roleListRef = viewChild(RoleList);
  newDrawerOpen = signal(false);
  infoDrawerOpen = signal(false);

  roleAction = signal<RoleActionEvent | null>(null);
  request: Partial<RoleRequest> = {};

  selectedRoles = signal<RoleView[]>([]);
  selectedRole = signal<RoleFormValue | undefined>(undefined);
  readonly importedRoles = signal<RoleSpreadsheetRow[]>([]);
  readonly importExportOpen = signal(false);

  protected readonly ModeType = ModeType;

  private readonly configStore = inject(ConfigStore);
  private readonly confirmService = inject(ConfirmService);
  private readonly modalService = inject(NzModalService);
  private readonly messageService = inject(NzMessageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly service = inject(RoleService);
  private readonly session = inject(SessionService);
  private readonly fileTitle =
    viewChild.required<TemplateRef<Record<string, never>>>('roleFileTitle');
  private activeImportExport?: NzModalRef<
    ImportExport<RoleSpreadsheetRow>,
    ImportExportResult<RoleSpreadsheetRow>
  >;

  constructor() {
    this.destroyRef.onDestroy(() => this.activeImportExport?.destroy());
    this.session.contextChanged$.pipe(takeUntilDestroyed()).subscribe(() => { this.newDrawerOpen.set(false); this.infoDrawerOpen.set(false); this.selectedRole.set(undefined); this.roleAction.set(null); this.selectedRoles.set([]); });
  }

  openImportExport(): void {
    if (this.importExportOpen() || this.roleListRef()?.loading()) return;
    const modal = this.modalService.create<
      ImportExport<RoleSpreadsheetRow>,
      ImportExportData<RoleSpreadsheetRow>,
      ImportExportResult<RoleSpreadsheetRow>
    >({
      nzTitle: this.fileTitle(),
      nzContent: ImportExport,
      nzData: hierarchicalImportExportData('role', this.roleListRef()?.data() ?? []),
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
      if (result?.action === 'import') {
        this.importedRoles.set(result.result.data);
        this.messageService.success('فایل نقش‌ها با موفقیت بررسی شد');
      }
    });
  }

  onRoleAction($event: RoleActionEvent) {
    const permission = $event.action === 'view' ? 'read' : $event.action === 'edit' ? 'update' : 'delete';
    if (!this.session.hasPermission(`roles.${permission}`)) return;
    if ($event.action === 'view' || $event.action === 'edit') {
      this.service.get($event.role.id).pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef)).subscribe({
        next: role => { this.roleAction.set({ ...$event, role }); this.selectedRole.set({ ...role, status: role.status ?? RoleStatus.Active, frontendLoginAllowed: false, adminPanelLoginAllowed: false, permissions: role.permissions.map(permission => permission.id) }); if ($event.action === 'edit') this.newDrawerOpen.set(true); else this.infoDrawerOpen.set(true); },
        error: (error: unknown) => this.messageService.error(mapApiError(error).message),
      });
      return;
    }
    if ($event.role.isSystem) return;
    this.roleAction.set($event);
    switch ($event.action) {
      case 'delete': {
        this.confirmService
          .confirm({
            title: 'حذف نقش',
            message: `آیا از حذف نقش "${$event.role.name}" اطمینان دارید؟`,
            variant: 'danger',
          })
          .pipe(filter(Boolean), takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef))
          .subscribe(() => {
            this.roleListRef()?.delete($event.role);
          });
        break;
      }
    }
  }

  onSelection(selected: RoleView[]) {
    this.selectedRoles.set(selected);
  }

  onNewRole(): void {
    if (!this.session.hasPermission('roles.create')) return;
    this.selectedRole.set(undefined);
    this.roleAction.set(null);
    this.newDrawerOpen.set(true);
  }

  filter($event: Partial<RoleRequest>): void {
    this.request = {
      ...this.request,
      ...$event,
    };
  }

  onUpsert(action: Action): void {
    this.configStore.getRoles();
    this.roleListRef()?.refreshList(action);
  }

  onClearAll(): void {
    this.selectedRoles.set([]);
    this.roleListRef()?.clearAllSelected();
  }
}
