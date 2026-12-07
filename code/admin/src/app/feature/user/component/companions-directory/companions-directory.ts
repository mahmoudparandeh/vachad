import { Component, computed, DestroyRef, effect, inject, input, linkedSignal, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzMessageService } from 'ng-zorro-antd/message';
import { filter, finalize, switchMap, takeUntil } from 'rxjs';
import { mapApiError } from '../../../../core/api/api-error';
import type { ApiOperations, CompanionResponseDto, PersonnelCompanionInputDto, PersonnelResponseDto, UpdateCompanionDto, UpdateUnifiedCompanionDto } from '../../../../core/api/generated-contracts';
import { CompanionsApiService } from '../../../../core/service/companions-api.service';
import { SessionService } from '../../../../core/service/session.service';
import { ConfirmService } from '../../../../pattern/confirm/service/confirm';
import { DirectorySpreadsheet } from '../../../../pattern/export/service/directory-spreadsheet';
import { PersonEditor } from '../../../../pattern/person-editor/person-editor';
import { PersonFields } from '../../../../pattern/person-editor/person-fields';
import { PersonSummary } from '../../../../pattern/person-editor/person-summary';
import { SearchInputComponent } from '../../../../ui/search-input/search-input';
import { ParentCompanionsStore } from '../../store/parent-companions.store';

export const relationshipLabels = { CHILD: 'فرزند', FATHER: 'پدر', MOTHER: 'مادر', SPOUSE: 'همسر' } as const;

@Component({
  selector: 'app-companions-directory',
  imports: [FormsModule, FormField, NzButtonComponent, NzDrawerModule, NzFormModule, NzSelectModule, NzTableModule, SearchInputComponent, PersonFields, PersonSummary],
  providers: [ParentCompanionsStore, PersonEditor, DirectorySpreadsheet],
  templateUrl: './companions-directory.html', host: { class: 'block w-full' },
})
export class CompanionsDirectory {
  readonly parent = input.required<PersonnelResponseDto>();
  protected readonly store = inject(ParentCompanionsStore);
  protected readonly person = inject(PersonEditor);
  protected readonly session = inject(SessionService);
  private readonly service = inject(CompanionsApiService);
  private readonly confirm = inject(ConfirmService);
  private readonly message = inject(NzMessageService);
  private readonly sheet = inject(DirectorySpreadsheet);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly query = signal<Omit<ApiOperations['GET /personnel-companions/all']['query'], 'parentId'>>({ sortBy: 'createdAt', sortOrder: 'desc' });
  protected readonly drawer = signal<'create' | 'edit' | 'view' | null>(null);
  protected readonly id = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly relationships = Object.entries(relationshipLabels).map(([value, label]) => ({ value, label }));
  protected readonly labels = relationshipLabels;
  protected readonly value = linkedSignal<Required<PersonnelCompanionInputDto>>(() => {
    const detail = this.store.detail();
    return { parentId: detail?.parentId ?? this.parent().id, relationship: detail?.relationship ?? 'CHILD', cityId: detail?.cityId ?? null };
  });
  protected readonly fields = form(this.value, path => {
    required(path.relationship); required(path.parentId);
    disabled(path.cityId, { when: () => !this.session.hasPermission('cities.read') || this.store.citiesLoading() || !!this.store.citiesError() });
  });
  protected readonly cities = computed(() => {
    const rows = this.store.cityEntities().map(city => ({ label: city.name, value: city.id }));
    const detail = this.store.detail(); if (detail?.cityId && !rows.some(row => row.value === detail.cityId)) rows.push({ label: `${detail.city?.name ?? 'شهر ثبت‌شده'} (حفظ مقدار فعلی)`, value: detail.cityId });
    return rows;
  });

  constructor() {
    effect(() => { const parentId = this.parent().id; const query = this.query(); const allowed = this.can('read'); untracked(() => { if (allowed) this.store.load({ ...query, parentId }); }); });
    effect(() => { const detail = this.store.detail(); const mode = this.drawer(); if (detail && mode) untracked(() => this.person.initialize(mode, detail.person)); });
    this.session.contextChanged$.pipe(takeUntilDestroyed()).subscribe(() => this.close());
  }
  protected can(action: string): boolean { return this.session.hasPermission(`personnel-companions.${action}`); }
  protected canCreate(): boolean { return this.can('create') && this.session.hasPermission('persons.read'); }
  protected filter(query: Partial<Omit<ApiOperations['GET /personnel-companions/all']['query'], 'parentId'>>): void { this.query.update(current => ({ ...current, ...query })); }
  protected reload(): void { if (this.can('read')) this.store.load({ ...this.query(), parentId: this.parent().id }); }
  protected open(mode: 'create' | 'edit' | 'view', id: string | null = null): void {
    if (mode === 'create' ? !this.canCreate() : !this.can('read') || (mode === 'edit' && !this.can('update'))) return;
    this.store.loadDetail(null); this.person.initialize(mode); this.id.set(id); this.drawer.set(mode); this.error.set('');
    if (id) this.store.loadDetail(id);
    if (mode !== 'view') this.store.loadCities();
  }
  protected close(): void { this.drawer.set(null); this.id.set(null); this.error.set(''); this.store.loadDetail(null); this.person.reset(); }
  protected retry(): void { this.store.loadDetail(this.id()); }
  protected save(event: Event): void {
    event.preventDefault(); this.person.attempted.set(true); this.fields().markAsTouched();
    const mode = this.drawer(); const original = this.store.detail();
    if (this.saving() || !this.person.ready() || !this.fields().valid() || (mode !== 'create' && mode !== 'edit')) return;
    if (mode === 'create' ? !this.canCreate() : !this.can('update') || !original) return;
    const value = this.value(); const companion: UpdateCompanionDto = original ? { ...(value.cityId !== original.cityId ? { cityId: value.cityId } : {}), ...(value.relationship !== original.relationship ? { relationship: value.relationship } : {}) } : value;
    const person = this.person.changes(); const body: UpdateUnifiedCompanionDto = { ...(person ? { person } : {}), ...(Object.keys(companion).length ? { companion } : {}) };
    if (original && !Object.keys(body).length) { this.close(); return; }
    this.saving.set(true); this.error.set('');
    const request = original ? this.service.update(original.id, body) : this.service.create({ person: this.person.createPerson(), companion: value });
    request.pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false))).subscribe({ next: () => { this.message.success('همراه پرونده ذخیره شد.'); this.close(); this.reload(); }, error: (error: unknown) => this.error.set(mapApiError(error).message) });
  }
  protected delete(item: CompanionResponseDto): void {
    if (!this.can('delete') || this.saving()) return;
    this.confirm.confirm({ title: 'حذف همراه', message: `آیا از حذف همراه «${item.person.firstName} ${item.person.lastName}» مطمئن هستید؟ هویت شخص و پرونده والد حذف نمی‌شوند.`, variant: 'danger', confirmText: 'حذف', cancelText: 'انصراف' }).pipe(filter(Boolean), switchMap(() => { this.saving.set(true); return this.service.delete(item.id).pipe(finalize(() => this.saving.set(false))); }), takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef)).subscribe({ next: () => { this.message.success('همراه حذف شد.'); this.reload(); }, error: (error: unknown) => this.error.set(mapApiError(error).message) });
  }
  protected export(): void { this.sheet.open('همراهان', this.store.entities().map(item => ({ firstName: item.person.firstName, lastName: item.person.lastName, nationalCode: item.person.nationalCode, relationship: relationshipLabels[item.relationship] })), { firstName: 'نام', lastName: 'نام خانوادگی', nationalCode: 'کد ملی', relationship: 'نسبت' }); }
}
