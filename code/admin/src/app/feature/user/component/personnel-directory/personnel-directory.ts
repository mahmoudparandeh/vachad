import { Component, computed, DestroyRef, effect, inject, linkedSignal, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { disabled, form, FormField, maxLength, required } from '@angular/forms/signals';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { filter, finalize, switchMap, takeUntil } from 'rxjs';
import { mapApiError } from '../../../../core/api/api-error';
import type { PersonnelInputDto, PersonnelResponseDto, UpdatePersonnelDto, UpdateUnifiedPersonnelDto } from '../../../../core/api/generated-contracts';
import { PersonnelApiService, type PersonnelQuery } from '../../../../core/service/personnel-api.service';
import { SessionService } from '../../../../core/service/session.service';
import { firstError } from '../../../../core/util/form.helper';
import { ConfirmService } from '../../../../pattern/confirm/service/confirm';
import { DirectorySpreadsheet } from '../../../../pattern/export/service/directory-spreadsheet';
import { PersonEditor } from '../../../../pattern/person-editor/person-editor';
import { PersonFields } from '../../../../pattern/person-editor/person-fields';
import { PersonSummary } from '../../../../pattern/person-editor/person-summary';
import { SearchInputComponent } from '../../../../ui/search-input/search-input';
import { PersonnelDirectoryStore } from '../../store/directory.store';
import { PersonnelOptionsStore } from '../../store/personnel-options.store';
import { CompanionsDirectory } from '../companions-directory/companions-directory';

type PersonnelDraft = Required<PersonnelInputDto>;
const emptyPersonnel = (): PersonnelDraft => ({ companyId: '', personnelCode: '', cityId: null, unitId: null, positionId: null, fieldId: null, status: 'UNDER_REVIEW', organizationalStatus: 'UNDER_REVIEW' });
export const personnelStatusLabel = (status: PersonnelResponseDto['status']): string => status === 'APPROVED' ? 'تأیید شده' : status === 'REJECTED' ? 'رد شده' : 'در حال بررسی';

@Component({
  selector: 'app-personnel-directory',
  imports: [FormsModule, FormField, NzButtonComponent, NzDrawerModule, NzFormModule, NzInputModule, NzSelectModule, NzTableModule, SearchInputComponent, PersonFields, PersonSummary, CompanionsDirectory],
  providers: [PersonnelDirectoryStore, PersonnelOptionsStore, PersonEditor, DirectorySpreadsheet],
  templateUrl: './personnel-directory.html', host: { class: 'block w-full' },
})
export class PersonnelDirectory {
  protected readonly store = inject(PersonnelDirectoryStore);
  protected readonly options = inject(PersonnelOptionsStore);
  protected readonly person = inject(PersonEditor);
  protected readonly session = inject(SessionService);
  private readonly service = inject(PersonnelApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly message = inject(NzMessageService);
  private readonly sheet = inject(DirectorySpreadsheet);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly statusLabel = personnelStatusLabel;
  protected readonly firstError = firstError;
  protected readonly query = signal<PersonnelQuery>({ page: 1, limit: 20, sortBy: 'createdAt', sortOrder: 'desc' });
  protected readonly drawer = signal<'create' | 'edit' | 'view' | 'companions' | null>(null);
  protected readonly id = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly selected = signal<string[]>([]);
  protected readonly value = linkedSignal<PersonnelDraft>(() => {
    const item = this.store.detail();
    return item ? { companyId: item.companyId, personnelCode: item.personnelCode, cityId: item.cityId, unitId: item.unitId, positionId: item.positionId, fieldId: item.fieldId, status: item.status, organizationalStatus: item.organizationalStatus } : emptyPersonnel();
  });
  protected readonly fields = form(this.value, path => {
    required(path.companyId, { message: 'انتخاب شرکت الزامی است.' }); required(path.personnelCode, { message: 'کد پرسنلی الزامی است.' }); maxLength(path.personnelCode, 50, { message: 'کد پرسنلی حداکثر ۵۰ نویسه دارد.' });
    disabled(path.companyId, { when: () => !this.session.hasPermission('companies.read') || this.options.loading() || !!this.options.error() });
    for (const [key, permission] of [['cityId', 'cities.read'], ['unitId', 'units.read'], ['positionId', 'positions.read'], ['fieldId', 'fields.read']] as const) disabled(path[key], { when: () => !this.session.hasPermission(permission) || this.options.loading() || !!this.options.error() });
  });
  protected readonly referenceFields = computed(() => [
    { key: 'cityId' as const, label: 'شهر', rows: this.options.cityEntities(), original: this.store.detail()?.city },
    { key: 'unitId' as const, label: 'واحد', rows: this.options.unitEntities(), original: this.store.detail()?.unit },
    { key: 'positionId' as const, label: 'سمت', rows: this.options.positionEntities(), original: this.store.detail()?.position },
    { key: 'fieldId' as const, label: 'رشته', rows: this.options.fieldEntities(), original: this.store.detail()?.field },
  ].map(field => ({ ...field, options: [...field.rows.map(row => ({ label: row.name, value: row.id })), ...(this.value()[field.key] && !field.rows.some(row => row.id === this.value()[field.key]) ? [{ label: `${field.original?.name ?? 'مرجع ثبت‌شده'} (حفظ مقدار فعلی)`, value: this.value()[field.key]! }] : [])] })));
  protected readonly companyOptions = computed(() => {
    const rows = this.options.companyEntities().map(item => ({ label: item.name, value: item.id }));
    const detail = this.store.detail(); if (detail && !rows.some(row => row.value === detail.companyId)) rows.push({ label: detail.company.name, value: detail.companyId });
    return rows;
  });

  constructor() {
    effect(() => { const query = this.query(); const allowed = this.can('read'); untracked(() => { if (allowed) this.store.loadList(query); else this.store.clear(); this.selected.set([]); }); });
    effect(() => { const item = this.store.detail(); const mode = this.drawer(); if (item && mode && mode !== 'companions') untracked(() => this.person.initialize(mode, item.person)); });
    this.options.load();
    this.session.contextChanged$.pipe(takeUntilDestroyed()).subscribe(() => this.close());
  }
  protected can(action: string): boolean { return this.session.hasPermission(`personnel.${action}`); }
  protected canCreate(): boolean { return this.can('create') && this.session.hasPermission('persons.read'); }
  protected filter(query: Partial<PersonnelQuery>): void { this.query.update(current => ({ ...current, ...query, page: 1 })); }
  protected page(page: number): void { this.query.update(query => ({ ...query, page })); }
  protected reload(): void { if (this.can('read')) this.store.loadList(this.query()); }
  protected toggle(id: string, checked: boolean): void { this.selected.update(ids => checked ? [...ids, id] : ids.filter(value => value !== id)); }
  protected open(mode: 'create' | 'edit' | 'view' | 'companions', id: string | null = null): void {
    if (mode === 'create' ? !this.canCreate() : !this.can('read') || (mode === 'edit' && !this.can('update')) || (mode === 'companions' && !this.session.hasPermission('personnel-companions.read'))) return;
    this.store.loadDetail(null); this.person.initialize(mode === 'companions' ? 'view' : mode); this.error.set(''); this.id.set(id); this.drawer.set(mode);
    if (id) this.store.loadDetail(id);
    if (mode === 'create' || mode === 'edit') this.options.load();
  }
  protected close(): void { this.drawer.set(null); this.id.set(null); this.error.set(''); this.store.loadDetail(null); this.person.reset(); }
  protected retry(): void { this.store.loadDetail(this.id()); }
  protected save(event: Event): void {
    event.preventDefault(); this.person.attempted.set(true); this.fields().markAsTouched();
    const mode = this.drawer(); const original = this.store.detail();
    if (this.saving() || !this.person.ready() || !this.value().companyId || !this.value().personnelCode.trim() || !this.fields().valid() || (mode !== 'create' && mode !== 'edit')) return;
    if (mode === 'create' ? !this.canCreate() : !this.can('update') || !original) return;
    const value = { ...this.value(), personnelCode: this.value().personnelCode.trim() };
    const changes: UpdatePersonnelDto = {};
    if (original) for (const key of ['companyId', 'personnelCode', 'cityId', 'unitId', 'positionId', 'fieldId', 'status', 'organizationalStatus'] as const) {
      // Object.assign retains the generated DTO property types while selecting changed keys.
      if (value[key] !== original[key]) Object.assign(changes, { [key]: value[key] });
    }
    const person = this.person.changes();
    const body: UpdateUnifiedPersonnelDto = { ...(person ? { person } : {}), ...(Object.keys(changes).length ? { personnel: changes } : {}) };
    if (original && !Object.keys(body).length) { this.close(); return; }
    this.saving.set(true); this.error.set('');
    const request = original ? this.service.update(original.id, body) : this.service.create({ person: this.person.createPerson(), personnel: value });
    request.pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false))).subscribe({ next: () => { this.message.success('پرونده پرسنلی ذخیره شد.'); this.close(); this.reload(); }, error: (error: unknown) => this.error.set(mapApiError(error).message) });
  }
  protected delete(item: PersonnelResponseDto): void {
    if (!this.can('delete') || this.saving()) return;
    this.confirm.confirm({ title: 'حذف پرونده پرسنلی', message: `آیا از حذف پرونده «${item.person.firstName} ${item.person.lastName}» با کد «${item.personnelCode}» مطمئن هستید؟`, variant: 'danger', confirmText: 'حذف', cancelText: 'انصراف' }).pipe(filter(Boolean), switchMap(() => { this.saving.set(true); return this.service.delete(item.id).pipe(finalize(() => this.saving.set(false))); }), takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.message.success('پرونده حذف شد.'); this.reload(); }, error: (error: unknown) => this.error.set(mapApiError(error).message) });
  }
  protected export(): void {
    this.sheet.open('پرسنل', this.store.entities().filter(item => !this.selected().length || this.selected().includes(item.id)).map(item => ({ firstName: item.person.firstName, lastName: item.person.lastName, nationalCode: item.person.nationalCode, phone: item.person.phone ?? '', personnelCode: item.personnelCode, company: item.company.name, status: personnelStatusLabel(item.status), organizationalStatus: personnelStatusLabel(item.organizationalStatus) })), { firstName: 'نام', lastName: 'نام خانوادگی', nationalCode: 'کد ملی', phone: 'شماره همراه', personnelCode: 'کد پرسنلی', company: 'شرکت', status: 'وضعیت پرسنلی', organizationalStatus: 'وضعیت سازمانی' });
  }
}
