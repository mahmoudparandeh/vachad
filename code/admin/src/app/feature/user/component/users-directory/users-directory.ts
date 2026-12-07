import { Component, computed, DestroyRef, effect, ErrorHandler, inject, linkedSignal, Renderer2, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { disabled, form, FormField } from '@angular/forms/signals';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { EMPTY, filter, finalize, Observable, Subscription, switchMap, take, takeUntil } from 'rxjs';
import { mapApiError } from '../../../../core/api/api-error';
import type { UpdateUnifiedUserDto, UpdateUserInputDto, UserResponseDto } from '../../../../core/api/generated-contracts';
import { FilesApiService } from '../../../../core/service/files-api.service';
import { SessionService } from '../../../../core/service/session.service';
import { UsersApiService, type UsersQuery } from '../../../../core/service/users-api.service';
import { ConfirmService } from '../../../../pattern/confirm/service/confirm';
import { DirectorySpreadsheet } from '../../../../pattern/export/service/directory-spreadsheet';
import { PersonEditor } from '../../../../pattern/person-editor/person-editor';
import { PersonFields } from '../../../../pattern/person-editor/person-fields';
import { PersonSummary } from '../../../../pattern/person-editor/person-summary';
import { SearchInputComponent } from '../../../../ui/search-input/search-input';
import { CropperModalComponent, type CropperModalData } from '../../../../ui/cropper-modal/cropper-modal.component';
import { UsersDirectoryStore } from '../../store/directory.store';
import { RoleOptionsStore } from '../../store/role-options.store';

type AccountDraft = { roleIds: string[]; status: UserResponseDto['status']; avatarFileId: string | null };

@Component({
  selector: 'app-users-directory',
  imports: [FormsModule, FormField, NzButtonComponent, NzDrawerModule, NzFormModule, NzInputModule, NzSelectModule, NzTableModule, SearchInputComponent, PersonFields, PersonSummary],
  providers: [UsersDirectoryStore, RoleOptionsStore, PersonEditor, DirectorySpreadsheet],
  templateUrl: './users-directory.html', host: { class: 'block w-full' },
})
export class UsersDirectory {
  protected readonly store = inject(UsersDirectoryStore);
  protected readonly roles = inject(RoleOptionsStore);
  protected readonly person = inject(PersonEditor);
  protected readonly session = inject(SessionService);
  private readonly service = inject(UsersApiService);
  private readonly files = inject(FilesApiService);
  private readonly modal = inject(NzModalService);
  private readonly renderer = inject(Renderer2);
  private readonly errors = inject(ErrorHandler);
  private avatarWork?: Subscription;
  private readonly confirm = inject(ConfirmService);
  private readonly message = inject(NzMessageService);
  private readonly sheet = inject(DirectorySpreadsheet);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly query = signal<UsersQuery>({ page: 1, limit: 20, sortBy: 'createdAt', sortOrder: 'desc', deleted: 'exclude' });
  protected readonly drawer = signal<'create' | 'edit' | 'view' | null>(null);
  protected readonly id = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly uploading = signal(false);
  protected readonly cropping = signal(false);
  protected readonly error = signal('');
  protected readonly replaceRoles = signal(false);
  protected readonly selected = signal<string[]>([]);
  protected readonly avatarUrl = signal<string | null>(null);
  protected readonly account = linkedSignal<AccountDraft>(() => {
    const user = this.store.detail();
    return { roleIds: user?.roles.map(role => role.id) ?? [], status: user?.status ?? 'ACTIVE', avatarFileId: user?.avatar?.id ?? null };
  });
  protected readonly accountForm = form(this.account, path => {
    disabled(path.status, { when: () => this.drawer() === 'edit' && !this.can('change-status') });
    disabled(path.roleIds, { when: () => !this.replaceRoles() || !this.session.hasPermission('roles.read') || !!this.roles.error() });
  });
  protected readonly roleOptions = computed(() => {
    const roles = new Map(this.roles.entities().map(role => [role.id, { label: role.name, value: role.id }]));
    for (const role of this.store.detail()?.roles ?? []) if (!roles.has(role.id)) roles.set(role.id, { label: role.name, value: role.id });
    return [...roles.values()];
  });

  constructor() {
    effect(() => {
      const allowed = this.can('read'); const query = this.query();
      untracked(() => { if (allowed) this.store.loadList(query); else this.store.clear(); this.selected.set([]); });
    });
    effect(() => { const item = this.store.detail(); const mode = this.drawer(); if (item && mode) untracked(() => { this.person.initialize(mode, item.person); this.avatarUrl.set(item.avatar?.url ?? null); }); });
    this.session.contextChanged$.pipe(takeUntilDestroyed()).subscribe(() => this.close());
  }
  protected can(action: string): boolean { return this.session.hasPermission(`users.${action}`); }
  protected canCreate(): boolean { return this.can('create') && this.session.hasPermission('persons.read'); }
  protected filter(query: Partial<UsersQuery>): void { this.query.update(current => ({ ...current, ...query, page: 1 })); }
  protected page(page: number): void { this.query.update(query => ({ ...query, page })); }
  protected reload(): void { if (this.can('read')) this.store.loadList(this.query()); }
  protected toggle(id: string, checked: boolean): void { this.selected.update(ids => checked ? [...ids, id] : ids.filter(value => value !== id)); }
  protected open(mode: 'create' | 'edit' | 'view', id: string | null = null): void {
    if (mode === 'create' ? !this.canCreate() : !this.can('read') || (mode === 'edit' && !this.can('update'))) return;
    this.store.loadDetail(null); this.person.initialize(mode); this.error.set(''); this.avatarUrl.set(null);
    this.id.set(id); this.drawer.set(mode); this.replaceRoles.set(mode === 'create');
    if (id) this.store.loadDetail(id);
    if (mode !== 'view') this.roles.load(1);
  }
  protected close(): void { this.avatarWork?.unsubscribe(); this.drawer.set(null); this.id.set(null); this.error.set(''); this.store.loadDetail(null); this.person.reset(); this.avatarUrl.set(null); }
  protected retry(): void { this.store.loadDetail(this.id()); }

  protected save(event: Event): void {
    event.preventDefault(); this.person.attempted.set(true);
    const mode = this.drawer(); const original = this.store.detail();
    if (this.saving() || this.uploading() || !this.person.ready() || (mode !== 'create' && mode !== 'edit')) return;
    if (mode === 'create' ? !this.canCreate() : !this.can('update') || !original) return;
    const value = this.account();
    const user: UpdateUserInputDto = original ? {
      ...(this.replaceRoles() && JSON.stringify([...value.roleIds].sort()) !== JSON.stringify(original.roles.map(role => role.id).sort()) ? { roleIds: value.roleIds } : {}),
      ...(this.can('change-status') && value.status !== original.status ? { status: value.status } : {}),
      ...(value.avatarFileId !== (original.avatar?.id ?? null) ? { avatarFileId: value.avatarFileId } : {}),
    } : { roleIds: value.roleIds, status: value.status, ...(value.avatarFileId ? { avatarFileId: value.avatarFileId } : {}) };
    const person = this.person.changes();
    const body: UpdateUnifiedUserDto = { ...(person ? { person } : {}), ...(Object.keys(user).length ? { user } : {}) };
    if (original && !Object.keys(body).length) { this.close(); return; }
    this.saving.set(true); this.error.set('');
    const request = original ? this.service.update(original.id, body) : this.service.create({ person: this.person.createPerson(), user });
    request.pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false))).subscribe({
      next: saved => { this.message.success('حساب کاربر ذخیره شد.'); this.close(); if (saved.id === this.session.userSignal()?.id) void this.session.refreshAuthority(); else this.reload(); },
      error: (error: unknown) => this.error.set(mapApiError(error).message),
    });
  }
  protected upload(event: Event): void {
    const input = event.target; if (!(input instanceof HTMLInputElement)) return;
    const file = input.files?.[0]; input.value = '';
    if (!file || this.uploading() || !this.session.hasPermission('files.upload')) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { this.error.set('تصویر باید PNG، JPEG یا WebP باشد.'); return; }
    this.uploading.set(true); this.error.set('');
    this.cropping.set(true);
    const imageUrl = URL.createObjectURL(file);
    try {
      const crop = this.modal.create<CropperModalComponent, CropperModalData, File>({
        nzTitle: 'برش تصویر', nzContent: CropperModalComponent, nzData: { imageUrl, fileName: file.name },
        nzDirection: 'rtl', nzStyle: { textAlign: 'start' }, nzCentered: true,
        nzWidth: 'min(720px, calc(100vw - 32px))', nzBodyStyle: { height: 'min(60vh, 520px)' },
        nzOkText: 'برش و بارگذاری', nzCancelText: 'انصراف', nzOkDisabled: true, nzMaskClosable: false,
        nzOnOk: instance => { const result = instance.getFile(); if (result) crop.close(result); return false; },
      });
      this.renderer.setAttribute(crop.getElement(), 'aria-label', 'برش تصویر');
      this.renderer.setAttribute(crop.getElement(), 'aria-modal', 'true');
      this.avatarWork = crop.afterClose.pipe(take(1), switchMap(result => {
        this.cropping.set(false);
        return result ? this.files.uploadAvatar(result) : EMPTY;
      }), takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef), finalize(() => {
        this.uploading.set(false); this.cropping.set(false); URL.revokeObjectURL(imageUrl); crop.destroy();
      })).subscribe({
        next: uploaded => { this.account.update(value => ({ ...value, avatarFileId: uploaded.id })); this.avatarUrl.set(uploaded.url); },
        error: (error: unknown) => this.error.set(mapApiError(error).message),
      });
    } catch {
      this.uploading.set(false); this.cropping.set(false); URL.revokeObjectURL(imageUrl);
      this.error.set('آماده‌سازی تصویر انجام نشد. دوباره تلاش کنید.');
      this.errors.handleError(new Error('Account avatar cropper initialization failed'));
    }
  }
  protected removeAvatar(): void { this.account.update(value => ({ ...value, avatarFileId: null })); this.avatarUrl.set(null); }
  protected action(item: UserResponseDto, action: 'delete' | 'restore' | 'status'): void {
    const permission = action === 'status' ? 'change-status' : action;
    if (!this.can(permission) || this.saving()) return;
    const label = action === 'delete' ? 'حذف' : action === 'restore' ? 'بازیابی' : item.status === 'ACTIVE' ? 'غیرفعال‌سازی' : 'فعال‌سازی';
    this.confirm.confirm({ title: `${label} کاربر`, message: `آیا از ${label} حساب «${item.person.firstName} ${item.person.lastName}» مطمئن هستید؟`, variant: action === 'delete' ? 'danger' : 'default', confirmText: label, cancelText: 'انصراف' }).pipe(filter(Boolean), switchMap(() => {
      this.saving.set(true); this.error.set('');
      const request: Observable<unknown> = action === 'delete' ? this.service.delete(item.id) : action === 'restore' ? this.service.restore(item.id) : this.service.status(item.id, item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
      return request.pipe(finalize(() => this.saving.set(false)));
    }), takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.message.success(`${label} حساب انجام شد.`); if (item.id === this.session.userSignal()?.id) this.session.expire(); else this.reload(); },
      error: (error: unknown) => this.error.set(mapApiError(error).message),
    });
  }
  protected export(): void {
    this.sheet.open('کاربران', this.store.entities().filter(item => !this.selected().length || this.selected().includes(item.id)).map(item => ({ firstName: item.person.firstName, lastName: item.person.lastName, nationalCode: item.person.nationalCode, phone: item.person.phone ?? '', roles: item.roles.map(role => role.name).join('، '), status: item.status === 'ACTIVE' ? 'فعال' : 'غیرفعال' })), { firstName: 'نام', lastName: 'نام خانوادگی', nationalCode: 'کد ملی', phone: 'شماره همراه', roles: 'نقش‌ها', status: 'وضعیت' });
  }
}
