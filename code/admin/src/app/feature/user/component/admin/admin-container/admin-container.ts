import { UserService } from '../../../service/user';
import { SessionService } from '../../../../../core/service/session.service';
import { mapApiError } from '../../../../../core/api/api-error';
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
import { filter, finalize, takeUntil } from 'rxjs';
import { Action } from '../../../../../core/model/action';
import { ModeType } from '../../../../../core/model/crud-mode';
import { ConfirmService } from '../../../../../pattern/confirm/service/confirm';
import { ImportExport } from '../../../../../pattern/export/component/import-export/import-export';
import {
  ImportExportData,
  ImportExportResult,
} from '../../../../../pattern/export/model/import-export.model';
import { UserActionEvent, UserDto, UserFormValue, UserRequest } from '../../../model/user.model';
import {
  hierarchicalImportExportData,
  localImportConfirmationMessage,
  UserSpreadsheetRow,
} from '../../user-import-export';
import { UserList } from '../../user/user-list/user-list';
import { AdminActionBar } from '../admin-action-bar/admin-action-bar';
import { AdminFormDrawer } from '../admin-form-drawer/admin-form-drawer';
import { AdminInfoDrawer } from '../admin-info-drawer/admin-info-drawer';
import { AdminList } from '../admin-list/admin-list';

@Component({
  imports: [AdminActionBar, NzDividerComponent, AdminList, AdminFormDrawer, AdminInfoDrawer],
  selector: 'app-admin-container',
  templateUrl: './admin-container.html',
})
export class AdminContainer {
  protected readonly session = inject(SessionService);
  readonly detailLoading = signal(false);
  readonly detailError = signal('');
  private detailVersion = 0;
  private readonly service = inject(UserService);
  

  userListRef = viewChild(AdminList);
  newDrawerOpen = signal(false);
  infoDrawerOpen = signal(false);

  userAction = signal<UserActionEvent | null>(null);

  selectedUsers = signal<UserDto[]>([]);
  selectedUser = signal<UserFormValue | undefined>(undefined);
  readonly importedUsers = signal<UserSpreadsheetRow[]>([]);
  readonly importExportOpen = signal(false);

  protected readonly ModeType = ModeType;
  request: Partial<UserRequest> = {};

  private readonly confirmService = inject(ConfirmService);
  private readonly modalService = inject(NzModalService);
  private readonly messageService = inject(NzMessageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly adminFileTitle =
    viewChild.required<TemplateRef<Record<string, never>>>('adminFileTitle');
  private activeImportExport?: NzModalRef<
    ImportExport<UserSpreadsheetRow>,
    ImportExportResult<UserSpreadsheetRow>
  >;

  constructor() {
    this.session.contextChanged$.pipe(takeUntilDestroyed()).subscribe(() => {
      this.detailVersion++; this.detailLoading.set(false); this.detailError.set(''); this.newDrawerOpen.set(false); this.infoDrawerOpen.set(false);
      this.selectedUser.set(undefined); this.selectedUsers.set([]); this.userAction.set(null);
    });
    this.destroyRef.onDestroy(() => this.activeImportExport?.destroy());
  }

  openImportExport(event: MouseEvent): void {
    const trigger = event.currentTarget;
    if (!(trigger instanceof HTMLButtonElement)) return;
    if (this.importExportOpen() || this.userListRef()?.loading()) return;
    const modal = this.modalService.create<
      ImportExport<UserSpreadsheetRow>,
      ImportExportData<UserSpreadsheetRow>,
      ImportExportResult<UserSpreadsheetRow>
    >({
      nzTitle: this.adminFileTitle(),
      nzContent: ImportExport,
      nzData: hierarchicalImportExportData('user', this.userListRef()?.data() ?? []),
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
        this.importedUsers.set(result.result.data);
        this.messageService.info(
          localImportConfirmationMessage(result.result.data.length, 'کاربر'),
          {
            nzDuration: 6000,
          },
        );
      }
    });
  }

  onUserAction($event: UserActionEvent, resolved = false) {
    const permission = $event.action === 'view' ? 'users.read' : $event.action === 'edit' ? 'users.update' : $event.action === 'delete' ? 'users.delete' : 'personnel-companions.create';
    if (!this.session.hasPermission(permission)) return;
    if (($event.action === 'view' || $event.action === 'edit') && !resolved) {
      const version = ++this.detailVersion; this.detailLoading.set(true); this.detailError.set('');
      this.service.get($event.user.id).pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef), finalize(() => { if (version === this.detailVersion) this.detailLoading.set(false); })).subscribe({
        next: detail => { if (version === this.detailVersion) this.onUserAction({ ...$event, user: detail }, true); },
        error: (error: unknown) => this.detailError.set(mapApiError(error).message),
      }); return;
    }

    this.userAction.set($event);
    switch ($event.action) {
      case 'edit': {
        this.newDrawerOpen.set(true);
        const userFormValue: UserFormValue = {
          id: $event.user.id,
          person: $event.user.person,
          avatarFileId: $event.user.avatarFileId,
          name: $event.user.name,
          lastName: $event.user.lastName ?? '',
          isAdmin: $event.user.isAdmin ? Boolean($event.user.isAdmin) : false,
          mobileNumber: $event.user.mobileNumber,
          avatar: $event.user.avatar,
          nationalId: $event.user.nationalId ?? '',
          roleIds: $event.user.roles.map((role) => role.id),
        };
        this.selectedUser.set(userFormValue);
        break;
      }
      case 'view': {
        this.infoDrawerOpen.set(true);
        break;
      }
      case 'delete': {
        this.confirmService
          .confirm({
            title: 'حذف کاربر',
            message: `آیا از حذف کاربر "${$event.user.name}" اطمینان دارید؟`,
            variant: 'danger',
          })
          .pipe(filter(Boolean), takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef))
          .subscribe(() => {
            this.userListRef()?.delete($event.user);
          });
        break;
      }
    }
  }

  onSelection(selected: UserDto[]) {
    this.selectedUsers.set(selected);
  }

  onNewUser(): void {
    if (!this.session.hasPermission('users.create') || !this.session.hasPermission('persons.read')) return;
    this.selectedUser.set(undefined);
    this.userAction.set(null);
    this.newDrawerOpen.set(true);
  }

  filter($event: Partial<UserRequest>): void {
    this.request = {
      ...this.request,
      ...$event,
    };
  }

  onUpsert(action: Action): void {
    this.userListRef()?.refreshList(action);
  }

  onClearAll(): void {
    this.selectedUsers.set([]);
    this.userListRef()?.clearAllSelected();
  }
}
