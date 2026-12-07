import { Component, computed, DestroyRef, effect, inject, input, linkedSignal, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { disabled, form, FormField, maxLength, minLength, required, submit } from '@angular/forms/signals';
import { FormsModule } from '@angular/forms';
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
import type { ReferenceResponseDto } from '../../../../core/api/generated-contracts';
import { ReferenceService, type ReferenceKind, type ReferenceQuery } from '../../../../core/service/reference.service';
import { SessionService } from '../../../../core/service/session.service';
import { firstError } from '../../../../core/util/form.helper';
import { ConfirmService } from '../../../../pattern/confirm/service/confirm';
import { ImportExport } from '../../../../pattern/export/component/import-export/import-export';
import type { ImportExportData, ImportExportResult } from '../../../../pattern/export/model/import-export.model';
import { SearchInputComponent } from '../../../../ui/search-input/search-input';
import { ReferenceStore } from '../../store/reference.store';
import { eligibleReferenceParents, referenceChanges } from './reference.helpers';
import { referenceSpreadsheet } from './reference.spreadsheet';

const labels = { cities: 'شهر', units: 'واحد', positions: 'سمت', fields: 'رشته' } as const;
type ReferenceForm = { name: string; status: boolean; parentId: string | null };

@Component({
  selector: 'app-reference',
  imports: [FormsModule, NzButtonComponent, NzDrawerModule, NzFormModule, NzInputModule, NzSelectModule, NzTableModule, FormField, SearchInputComponent],
  providers: [ReferenceStore],
  templateUrl: './reference.html',
  host: { class: 'block w-full' },
})
export class Reference {
  readonly kind = input.required<ReferenceKind>();
  protected readonly store = inject(ReferenceStore);
  protected readonly session = inject(SessionService);
  private readonly service = inject(ReferenceService);
  private readonly confirm = inject(ConfirmService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly label = computed(() => labels[this.kind()]);
  protected readonly query = signal<ReferenceQuery>({ page: 1, limit: 20, sortBy: 'createdAt', sortOrder: 'desc' });
  protected readonly drawer = signal<'create' | 'edit' | 'view' | null>(null);
  protected readonly selectedId = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly deleting = signal<string | null>(null);
  protected readonly saveError = signal('');
  protected readonly importOpen = signal(false);
  protected readonly firstError = firstError;
  protected readonly value = linkedSignal<ReferenceForm>(() => {
    const item = this.store.detail();
    return item ? { name: item.name, status: item.status, parentId: item.parentId } : { name: '', status: true, parentId: null };
  });
  protected readonly editForm = form(this.value, (path) => {
    disabled(path.parentId, { when: () => this.store.parentsLoading() || !!this.store.parentsError() });
    required(path.name, { message: 'نام الزامی است.' });
    minLength(path.name, 1, { message: 'نام الزامی است.' });
    maxLength(path.name, 120, { message: 'نام حداکثر ۱۲۰ نویسه دارد.' });
  });
  protected readonly parents = computed(() => eligibleReferenceParents(this.store.parentEntities(), this.selectedId(), this.value().status)
    .map((item) => ({ label: item.name, value: item.id })));
  protected readonly visibleRows = computed(() => {
    const flatten = (items: ReferenceResponseDto[], depth: number): Array<{ item: ReferenceResponseDto; depth: number }> => items.flatMap((item) => [{ item, depth }, ...flatten(item.children ?? [], depth + 1)]);
    return flatten(this.store.entities(), 0);
  });

  constructor() {
    effect(() => {
      const kind = this.kind();
      if (this.session.hasPermission(`${kind}.read`)) untracked(() => this.store.loadParents(kind));
    });
    effect(() => {
      const kind = this.kind();
      const query = this.query();
      const allowed = this.session.hasPermission(`${kind}.read`);
      untracked(() => {
        if (allowed) this.store.loadList({ kind, query });
        else { this.close(); this.store.clear(); }
      });
    });
    this.session.contextChanged$.pipe(takeUntilDestroyed()).subscribe(() => this.close());
  }

  protected can(action: string): boolean { return this.session.hasPermission(`${this.kind()}.${action}`); }
  protected parentName(id: string | null): string { return id ? this.store.parentEntityMap()[id]?.name ?? id : 'بدون والد'; }
  protected setSearch(search: string): void { this.query.update((query) => ({ ...query, search: search || undefined, page: 1 })); }
  protected setStatus(value: boolean | null): void { this.query.update((query) => ({ ...query, status: value ?? undefined, page: 1 })); }
  protected setParent(value: string | null): void { this.query.update((query) => ({ ...query, parentId: value ?? undefined, page: 1 })); }
  protected setHierarchy(value: boolean): void { this.query.update((query) => ({ ...query, hierarchical: value, page: 1 })); }
  protected setSort(value: 'createdAt-asc' | 'createdAt-desc' | 'name-asc' | 'name-desc'): void {
    this.query.update((query) => ({ ...query, sortBy: value.startsWith('name') ? 'name' : 'createdAt', sortOrder: value.endsWith('asc') ? 'asc' : 'desc', page: 1 }));
  }
  protected pageChanged(page: number): void { this.query.update((query) => ({ ...query, page })); }
  protected pageSizeChanged(limit: number): void { this.query.update((query) => ({ ...query, limit, page: 1 })); }
  protected reload(): void { this.store.loadList({ kind: this.kind(), query: this.query() }); }
  protected loadParents(): void { this.store.loadParents(this.kind()); }

  protected open(mode: 'create' | 'edit' | 'view', id: string | null = null): void {
    if (!this.can(mode === 'edit' ? 'update' : mode === 'view' ? 'read' : 'create')) return;
    this.store.loadDetail(null);
    this.value.set({ name: '', status: true, parentId: null });
    this.selectedId.set(id);
    this.saveError.set('');
    this.drawer.set(mode);
    this.loadParents();
    if (id) this.store.loadDetail({ kind: this.kind(), id });
  }

  protected close(): void {
    this.drawer.set(null);
    this.selectedId.set(null);
    this.saveError.set('');
    this.store.loadDetail(null);
  }

  protected retryDetail(): void {
    const id = this.selectedId();
    if (id) this.store.loadDetail({ kind: this.kind(), id });
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.saving()) return;
    if (!this.value().name.trim()) { this.saveError.set('نام نباید خالی یا فقط فاصله باشد.'); return; }
    const mode = this.drawer();
    if (mode !== 'create' && mode !== 'edit') return;
    if (!this.can(mode === 'create' ? 'create' : 'update')) return;
    const detail = this.store.detail();
    if (mode === 'edit' && !detail) return;
    void submit(this.editForm, async () => {
      const value = { ...this.value(), name: this.value().name.trim() };
      const changes = detail ? referenceChanges(detail, value) : value;
      if (detail && !Object.keys(changes).length) { this.close(); return; }
      this.saving.set(true);
      this.saveError.set('');
      const request = detail ? this.service.update(this.kind(), detail.id, changes) : this.service.create(this.kind(), value);
      request.pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false))).subscribe({
        next: () => { this.message.success(`${this.label()} با موفقیت ذخیره شد.`); this.close(); this.reload(); this.loadParents(); },
        error: (error: unknown) => this.saveError.set(mapApiError(error).message),
      });
    });
  }

  protected delete(item: ReferenceResponseDto): void {
    if (!this.can('delete') || this.deleting()) return;
    this.confirm.confirm({ title: `حذف ${this.label()}`, message: `آیا از حذف «${item.name}» مطمئن هستید؟ ارتباط‌های در حال استفاده ممکن است مانع حذف شوند.`, confirmText: 'حذف', cancelText: 'انصراف', variant: 'danger' }).pipe(
      filter(Boolean),
      switchMap(() => {
        this.deleting.set(item.id);
        return this.service.delete(this.kind(), item.id).pipe(finalize(() => this.deleting.set(null)));
      }),
      takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: () => { this.message.success(`${this.label()} حذف شد.`); this.reload(); this.loadParents(); },
      error: (error: unknown) => this.saveError.set(mapApiError(error).message),
    });
  }

  protected openImportExport(): void {
    if (this.importOpen()) return;
    this.importOpen.set(true);
    const modal = this.modal.create<ImportExport<ReferenceForm>, ImportExportData<ReferenceForm>, ImportExportResult<ReferenceForm>>({
      nzTitle: `درون‌ریزی / برون‌ریزی ${this.label()}`, nzContent: ImportExport,
      nzData: referenceSpreadsheet(this.label(), this.store.entities()), nzDirection: 'rtl', nzFooter: null, nzWidth: 'min(720px, calc(100vw - 32px))', nzCentered: true,
    });
    modal.afterClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result) => {
      this.importOpen.set(false);
      if (result?.action === 'import') this.message.info(`${result.result.data.length.toLocaleString('fa-IR')} ردیف بررسی شد؛ درون‌ریزی فقط پیش‌نمایش است و در سرور ذخیره نشد.`, { nzDuration: 6000 });
    });
    const cancellation = this.session.contextChanged$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => modal.destroy());
    modal.afterClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => cancellation.unsubscribe());
    this.destroyRef.onDestroy(() => modal.destroy());
  }
}
