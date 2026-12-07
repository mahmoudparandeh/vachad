import { Component, computed, DestroyRef, effect, inject, linkedSignal, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { disabled, form, FormField, maxLength, required, validate } from '@angular/forms/signals';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { filter, finalize, switchMap, takeUntil } from 'rxjs';
import { mapApiError } from '../../../../core/api/api-error';
import type { CompanyResponseDto, CreateCompanyDto, UpdateCompanyDto } from '../../../../core/api/generated-contracts';
import { CompaniesApiService, type CompaniesQuery } from '../../../../core/service/companies-api.service';
import { SessionService } from '../../../../core/service/session.service';
import { isValidMobile, toEnglishDigits } from '../../../../core/util/auth.helper';
import { firstError } from '../../../../core/util/form.helper';
import { ConfirmService } from '../../../../pattern/confirm/service/confirm';
import { DirectorySpreadsheet } from '../../../../pattern/export/service/directory-spreadsheet';
import { SearchInputComponent } from '../../../../ui/search-input/search-input';
import { CompanyDirectoryStore } from '../../store/company-directory.store';

type CompanyDraft = { name: string; type: CompanyResponseDto['type']; phone: string; parentId: string | null; status: boolean; representatives: string[] };
export function eligibleCompanyParents(items: CompanyResponseDto[], id: string | null): CompanyResponseDto[] {
  const excluded = new Set(id ? [id] : []);
  let changed = true;
  while (changed) { changed = false; for (const item of items) if (item.parentId && excluded.has(item.parentId) && !excluded.has(item.id)) { excluded.add(item.id); changed = true; } }
  return items.filter(item => !excluded.has(item.id));
}

@Component({
  selector: 'app-company-directory',
  imports: [FormsModule, FormField, NzButtonComponent, NzCheckboxModule, NzDrawerModule, NzFormModule, NzInputModule, NzSelectModule, NzTableModule, SearchInputComponent],
  providers: [CompanyDirectoryStore, DirectorySpreadsheet], templateUrl: './company-directory.html', host: { class: 'block w-full' },
})
export class CompanyDirectory {
  protected readonly store = inject(CompanyDirectoryStore);
  protected readonly session = inject(SessionService);
  private readonly service = inject(CompaniesApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly message = inject(NzMessageService);
  private readonly sheet = inject(DirectorySpreadsheet);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly query = signal<CompaniesQuery>({ page: 1, limit: 20, sortBy: 'createdAt', sortOrder: 'desc' });
  protected readonly mode = signal<'board' | 'list'>('board');
  protected readonly drawer = signal<'create' | 'edit' | 'view' | null>(null);
  protected readonly id = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly selected = signal<string[]>([]);
  protected readonly replaceRepresentatives = signal(false);
  protected readonly userSearch = signal('');
  protected readonly firstError = firstError;
  protected readonly types: Array<{ value: CompanyResponseDto['type']; label: string; key: '1' | '2' | '3' | '4' }> = [{ value: 'TYPE_1', label: 'نوع یک', key: '1' }, { value: 'TYPE_2', label: 'نوع دو', key: '2' }, { value: 'TYPE_3', label: 'نوع سه', key: '3' }, { value: 'TYPE_4', label: 'نوع چهار', key: '4' }];
  protected readonly value = linkedSignal<CompanyDraft>(() => {
    const item = this.store.detail();
    return item ? { name: item.name, type: item.type, phone: item.phone ?? '', parentId: item.parentId, status: item.status, representatives: item.representatives.map(user => user.id) } : { name: '', type: 'TYPE_1', phone: '', parentId: null, status: true, representatives: [] };
  });
  protected readonly fields = form(this.value, path => {
    required(path.name, { message: 'نام شرکت الزامی است.' }); maxLength(path.name, 120, { message: 'نام شرکت حداکثر ۱۲۰ نویسه دارد.' });
    required(path.parentId, { when: () => this.value().type !== 'TYPE_1', message: 'شرکت نوع دو تا چهار به والد نیاز دارد.' });
    disabled(path.parentId, { when: () => this.value().type === 'TYPE_1' || this.store.parentsLoading() || !!this.store.parentsError() });
    disabled(path.representatives, { when: () => !this.replaceRepresentatives() || !this.session.hasPermission('users.read') || !!this.store.usersError() });
    validate(path.phone, ({ value }) => !value() || isValidMobile(toEnglishDigits(value())) ? undefined : { kind: 'phone', message: 'شماره همراه معتبر ۱۱ رقمی وارد کنید.' });
  });
  protected readonly parents = computed(() => eligibleCompanyParents(this.store.parentEntities(), this.id()).map(item => ({ label: item.name, value: item.id })));
  protected readonly representatives = computed(() => {
    const rows = new Map(this.store.userEntities().map(user => [user.id, { label: `${user.person.firstName} ${user.person.lastName}`, value: user.id }]));
    for (const user of this.store.detail()?.representatives ?? []) if (!rows.has(user.id)) rows.set(user.id, { label: `${user.firstName} ${user.lastName}`, value: user.id });
    return [...rows.values()];
  });

  constructor() {
    effect(() => { const mode = this.mode(); const query = this.query(); const allowed = this.can('read'); untracked(() => { if (allowed) this.store.load({ mode, query }); else this.store.clear(); this.selected.set([]); }); });
    this.session.contextChanged$.pipe(takeUntilDestroyed()).subscribe(() => this.close());
  }
  protected can(action: string): boolean { return this.session.hasPermission(`companies.${action}`); }
  protected filter(query: Partial<CompaniesQuery>): void { this.query.update(current => ({ ...current, ...query, page: 1 })); }
  protected page(page: number): void { this.query.update(query => ({ ...query, page })); }
  protected reload(): void { if (this.can('read')) this.store.load({ mode: this.mode(), query: this.query() }); }
  protected toggle(id: string, checked: boolean): void { this.selected.update(ids => checked ? [...ids, id] : ids.filter(value => value !== id)); }
  protected label(type: CompanyResponseDto['type']): string { return this.types.find(item => item.value === type)?.label ?? type; }
  protected changeType(type: CompanyResponseDto['type']): void { this.value.update(value => ({ ...value, type, ...(type === 'TYPE_1' ? { parentId: null } : {}) })); }
  protected open(mode: 'create' | 'edit' | 'view', id: string | null = null): void {
    if (!this.can(mode === 'create' ? 'create' : 'read') || (mode === 'edit' && !this.can('update'))) return;
    this.store.loadDetail(null); this.id.set(id); this.drawer.set(mode); this.error.set(''); this.replaceRepresentatives.set(mode === 'create'); this.userSearch.set('');
    if (id) this.store.loadDetail(id);
    if (mode !== 'view') { this.store.loadParents(); this.store.loadUsers({ page: 1 }); }
  }
  protected close(): void { this.drawer.set(null); this.id.set(null); this.error.set(''); this.store.loadDetail(null); }
  protected retry(): void { this.store.loadDetail(this.id()); }
  protected searchUsers(search: string): void { this.userSearch.set(search); this.store.loadUsers({ page: 1, search: search || undefined }); }
  protected save(event: Event): void {
    event.preventDefault(); this.fields().markAsTouched();
    const original = this.store.detail(); const mode = this.drawer();
    if (this.saving() || !this.fields().valid() || !this.value().name.trim() || (mode !== 'create' && mode !== 'edit')) return;
    if (mode === 'create' ? !this.can('create') : !this.can('update') || !original) return;
    const value = this.value();
    const body: CreateCompanyDto = { name: value.name.trim(), type: value.type, phone: toEnglishDigits(value.phone).trim() || null, status: value.status, parentId: value.type === 'TYPE_1' ? null : value.parentId, ...(this.replaceRepresentatives() && this.session.hasPermission('users.read') ? { representatives: value.representatives } : {}) };
    const changes: UpdateCompanyDto = {};
    if (original) {
      for (const key of ['name', 'type', 'phone', 'status', 'parentId'] as const) if (body[key] !== original[key]) Object.assign(changes, { [key]: body[key] });
      if (body.representatives && JSON.stringify([...body.representatives].sort()) !== JSON.stringify(original.representatives.map(user => user.id).sort())) changes.representatives = body.representatives;
      if (!Object.keys(changes).length) { this.close(); return; }
    }
    this.saving.set(true); this.error.set('');
    const request = original ? this.service.update(original.id, changes) : this.service.create(body);
    request.pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false))).subscribe({ next: () => { this.message.success('شرکت ذخیره شد.'); this.close(); this.reload(); }, error: (error: unknown) => this.error.set(mapApiError(error).message) });
  }
  protected delete(item: CompanyResponseDto): void {
    if (!this.can('delete') || this.saving()) return;
    this.confirm.confirm({ title: 'حذف شرکت', message: `آیا از حذف شرکت «${item.name}» مطمئن هستید؟ شرکت دارای وابستگی ممکن است توسط سرور قابل حذف نباشد.`, variant: 'danger', confirmText: 'حذف', cancelText: 'انصراف' }).pipe(filter(Boolean), switchMap(() => { this.saving.set(true); return this.service.delete(item.id).pipe(finalize(() => this.saving.set(false))); }), takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.message.success('شرکت حذف شد.'); this.reload(); }, error: (error: unknown) => this.error.set(mapApiError(error).message) });
  }
  protected export(): void { this.sheet.open('شرکت‌ها', this.store.entities().filter(item => !this.selected().length || this.selected().includes(item.id)).map(item => ({ name: item.name, type: this.label(item.type), phone: item.phone ?? '', parent: item.parent?.name ?? '', status: item.status ? 'فعال' : 'غیرفعال', representatives: item.representatives.map(user => `${user.firstName} ${user.lastName}`).join('، ') })), { name: 'نام', type: 'نوع', phone: 'شماره همراه', parent: 'والد', status: 'وضعیت', representatives: 'نمایندگان' }); }
}
