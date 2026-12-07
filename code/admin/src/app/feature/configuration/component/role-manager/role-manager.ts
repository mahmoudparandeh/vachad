import { Component, DestroyRef, effect, inject, linkedSignal, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { form, FormField, maxLength, minLength, readonly as readonlyField, required, submit } from '@angular/forms/signals';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { filter, finalize, switchMap, takeUntil } from 'rxjs';
import { mapApiError } from '../../../../core/api/api-error';
import type { RoleResponseDto, UpdateRoleDto } from '../../../../core/api/generated-contracts';
import { AccessControlService, type RoleQuery } from '../../../../core/service/access-control.service';
import { SessionService } from '../../../../core/service/session.service';
import { firstError } from '../../../../core/util/form.helper';
import { ConfirmService } from '../../../../pattern/confirm/service/confirm';
import { ImportExport } from '../../../../pattern/export/component/import-export/import-export';
import type { ImportExportData, ImportExportResult } from '../../../../pattern/export/model/import-export.model';
import { SearchInputComponent } from '../../../../ui/search-input/search-input';
import { AccessControlStore } from '../../store/access-control.store';

type RoleForm = { name: string; slug: string; description: string };

@Component({
  selector: 'app-role-manager', providers: [AccessControlStore],
  imports: [FormsModule, FormField, NzButtonComponent, NzDrawerModule, NzFormModule, NzInputModule, NzSelectModule, NzTableModule, SearchInputComponent],
  templateUrl: './role-manager.html', host: { class: 'block w-full' },
})
export class RoleManager {
  protected readonly store = inject(AccessControlStore);
  protected readonly session = inject(SessionService);
  private readonly service = inject(AccessControlService);
  private readonly message = inject(NzMessageService);
  private readonly confirm = inject(ConfirmService);
  private readonly modal = inject(NzModalService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly query = signal<RoleQuery>({ page: 1, limit: 20, sortBy: 'createdAt', sortOrder: 'desc' });
  protected readonly drawer = signal<'create' | 'edit' | 'view' | 'permissions' | null>(null);
  protected readonly id = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly firstError = firstError;
  protected readonly description = (value: unknown) => typeof value === 'string' ? value : '';
  protected readonly value = linkedSignal<RoleForm>(() => {
    const role = this.store.detail();
    return role ? { name: role.name, slug: role.slug, description: this.description(role.description) } : { name: '', slug: '', description: '' };
  });
  protected readonly permissionIds = linkedSignal(() => this.store.detail()?.permissions.map((permission) => permission.id) ?? []);
  protected readonly roleForm = form(this.value, (path) => {
    readonlyField(path.slug, { when: () => !!this.store.detail()?.isSystem });
    required(path.name, { message: 'نام نقش الزامی است.' }); minLength(path.name, 2, { message: 'نام نقش حداقل دو نویسه دارد.' }); maxLength(path.name, 80, { message: 'نام نقش حداکثر ۸۰ نویسه دارد.' });
    required(path.slug, { message: 'نامک نقش الزامی است.' }); minLength(path.slug, 2, { message: 'نامک حداقل دو نویسه دارد.' }); maxLength(path.slug, 80, { message: 'نامک حداکثر ۸۰ نویسه دارد.' });
    maxLength(path.description, 255, { message: 'توضیح حداکثر ۲۵۵ نویسه دارد.' });
  });

  constructor() {
    effect(() => {
      const query = this.query();
      const allowed = this.session.hasPermission('roles.read');
      untracked(() => allowed ? this.store.loadList(query) : this.store.clear());
    });
    this.session.contextChanged$.pipe(takeUntilDestroyed()).subscribe(() => this.close());
  }
  protected can(action: string): boolean { return this.session.hasPermission(`roles.${action}`); }
  protected canAssign(): boolean { return this.session.check({ permissions: ['permissions.read', 'permissions.assign'], match: 'all' }); }
  protected search(search: string): void { this.query.update((query) => ({ ...query, search: search || undefined, page: 1 })); }
  protected page(page: number): void { this.query.update((query) => ({ ...query, page })); }
  protected reload(): void { this.store.loadList(this.query()); }
  protected open(mode: 'create' | 'edit' | 'view' | 'permissions', id: string | null = null): void {
    if (mode === 'permissions' ? !this.canAssign() : !this.can(mode === 'edit' ? 'update' : mode === 'create' ? 'create' : 'read')) return;
    this.store.loadDetail(null); this.error.set(''); this.id.set(id); this.drawer.set(mode);
    if (id) this.store.loadDetail(id);
    if (mode === 'permissions') this.store.loadPermissions(undefined);
  }
  protected close(): void { this.drawer.set(null); this.id.set(null); this.error.set(''); this.store.loadDetail(null); }
  protected retry(): void { this.store.loadDetail(this.id()); }
  protected retryPermissions(): void { this.store.loadPermissions(undefined); }

  protected save(event: Event): void {
    event.preventDefault();
    if (this.busy() || !this.can(this.drawer() === 'create' ? 'create' : 'update')) return;
    if (!this.value().name.trim() || !this.value().slug.trim()) { this.error.set('نام و نامک نباید خالی باشند.'); return; }
    const original = this.store.detail();
    if (this.drawer() !== 'create' && !original) return;
    void submit(this.roleForm, async () => {
      const value = { ...this.value(), name: this.value().name.trim(), slug: this.value().slug.trim() };
      const changes: UpdateRoleDto = original ? {
        ...(value.name !== original.name ? { name: value.name } : {}),
        ...(!original.isSystem && value.slug !== original.slug ? { slug: value.slug } : {}),
        ...(value.description !== this.description(original.description) ? { description: value.description } : {}),
      } : value;
      if (original && !Object.keys(changes).length) { this.close(); return; }
      this.busy.set(true); this.error.set('');
      const request = original ? this.service.update(original.id, changes) : this.service.create(value);
      request.pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef), finalize(() => this.busy.set(false))).subscribe({
        next: () => { this.message.success('نقش ذخیره شد.'); this.close(); this.reload(); },
        error: (error: unknown) => this.error.set(mapApiError(error).message),
      });
    });
  }

  protected savePermissions(): void {
    const role = this.store.detail();
    if (!role || !this.canAssign() || this.busy() || this.store.permissionsLoading() || this.store.permissionsError()) return;
    this.busy.set(true); this.error.set('');
    this.service.replacePermissions(role.id, this.permissionIds()).pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef), finalize(() => this.busy.set(false))).subscribe({
      next: () => {
        this.message.success('فهرست دسترسی‌های نقش جایگزین شد.'); this.close();
        if (role.id === this.session.activeRole()?.id) void this.session.refreshAuthority();
        else this.reload();
      },
      error: (error: unknown) => this.error.set(mapApiError(error).message),
    });
  }

  protected delete(role: RoleResponseDto): void {
    if (!this.can('delete') || role.isSystem || this.busy()) return;
    this.confirm.confirm({ title: 'حذف نقش', message: `آیا از حذف نقش «${role.name}» مطمئن هستید؟`, variant: 'danger', confirmText: 'حذف', cancelText: 'انصراف' }).pipe(
      filter(Boolean), switchMap(() => { this.busy.set(true); return this.service.delete(role.id).pipe(finalize(() => this.busy.set(false))); }),
      takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef),
    ).subscribe({ next: () => { this.message.success('نقش حذف شد.'); this.reload(); }, error: (error: unknown) => this.error.set(mapApiError(error).message) });
  }

  protected importExport(): void {
    const modal = this.modal.create<ImportExport<RoleForm>, ImportExportData<RoleForm>, ImportExportResult<RoleForm>>({
      nzTitle: 'درون‌ریزی / برون‌ریزی نقش‌ها', nzContent: ImportExport, nzDirection: 'rtl', nzFooter: null, nzWidth: 'min(720px, calc(100vw - 32px))',
      nzData: {
        rows: this.store.entities().map((role) => ({ name: role.name, slug: role.slug, description: this.description(role.description) })),
        exportOptions: { fileName: 'نقش‌ها', sheetName: 'نقش‌ها', rtl: true }, importConfirmationNotice: 'درون‌ریزی فقط پیش‌نمایش محلی است و در سرور ذخیره نمی‌شود.',
        columns: [
          { key: 'name', header: 'نام', type: 'string', required: true, validate: (value: unknown) => typeof value === 'string' && value.trim().length >= 2 && value.trim().length <= 80 ? null : 'نام باید ۲ تا ۸۰ نویسه باشد.' },
          { key: 'slug', header: 'نامک', type: 'string', required: true, validate: (value: unknown) => typeof value === 'string' && value.trim().length >= 2 && value.trim().length <= 80 ? null : 'نامک باید ۲ تا ۸۰ نویسه باشد.' },
          { key: 'description', header: 'توضیح', type: 'string', validate: (value: unknown) => typeof value === 'string' && value.length <= 255 ? null : 'توضیح حداکثر ۲۵۵ نویسه دارد.' },
        ],
      },
    });
    modal.afterClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result) => { if (result?.action === 'import') this.message.info('ردیف‌ها فقط بررسی شدند و در سرور ذخیره نشدند.'); });
    const cancellation = this.session.contextChanged$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => modal.destroy());
    modal.afterClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => cancellation.unsubscribe());
    this.destroyRef.onDestroy(() => modal.destroy());
  }
}
