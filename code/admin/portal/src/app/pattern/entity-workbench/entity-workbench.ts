import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzUploadModule, type NzUploadFile } from 'ng-zorro-antd/upload';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { form, FormField } from '@angular/forms/signals';
import { contracts, type OperationName } from '../../core/api/contract.gen';
import { Gateway } from '../../core/api/gateway';
import { appError } from '../../core/api/app-error';
import { cleanQuery, readPath, validateSchema } from '../../core/api/schema-tools';
import { Session } from '../../core/auth/session';
import { EntityApi, RESOURCE } from '../../core/domain/entity-api';
import { EntityStore } from '../../core/domain/entity-store';
import { Options } from '../../core/domain/options';
import { editorFields, formBody, formValues } from '../../core/domain/editor-schema';
import { display, details } from '../../core/domain/presentation';
import { label, valueLabels } from '../../core/domain/catalog';
import { Diagnostics } from '../../core/diagnostics/diagnostics';
import { Fields } from '../../ui/fields/fields';
import type { Field, FieldOption } from '../../ui/fields/field';
import { DataTable } from '../../ui/data-table/data-table';
import { FileUploader } from '../file-uploader/file-uploader';
import { fieldDirection, fieldGuidance, filterGuidance } from '../../core/domain/field-guidance';

@Component({
  selector: 'vc-entity-workbench',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NzButtonModule,
    NzIconModule,
    NzDrawerModule,
    NzUploadModule,
    NzTableModule,
    NzCheckboxModule,
    FormField,
    Fields,
    DataTable,
    RouterLink,
    FileUploader,
  ],
  templateUrl: './entity-workbench.html',
})
export class EntityWorkbench {
  readonly resource = inject(RESOURCE);
  readonly store = inject(EntityStore);
  readonly session = inject(Session);
  private readonly api = inject(EntityApi);
  private readonly gateway = inject(Gateway);
  private readonly lookups = inject(Options);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly diagnostics = inject(Diagnostics);
  readonly columns = this.resource.columns.map((column) =>
    ['company.name', 'parent.name', 'city.name'].includes(column)
      ? label(column.split('.')[0])
      : label(column),
  );
  readonly skeletons = [1, 2, 3, 4, 5];
  readonly filtersOpen = signal(false);
  readonly filterValues = signal<Record<string, unknown>>({});
  readonly options = signal<Record<string, readonly FieldOption[]>>({});
  readonly panel = signal('');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly selectedId = signal('');
  readonly selected = signal<unknown>(null);
  readonly values = signal<Record<string, unknown>>({});
  readonly original = signal<Record<string, unknown>>({});
  readonly fieldErrors = signal<Record<string, string>>({});
  readonly editorValid = signal(true);
  readonly confirmDelete = signal(false);
  readonly personFound = signal(false);
  readonly permissionOptions = signal<readonly FieldOption[]>([]);
  readonly permissionValues = signal<Record<string, boolean>>({});
  readonly permissionForm = form(this.permissionValues);
  readonly permissionIds = computed(() => Object.entries(this.permissionValues()).filter(([, checked]) => checked).map(([id]) => id));
  readonly excelRows = signal<string[][]>([]);
  readonly query = toSignal(
    this.route.queryParamMap.pipe(
      map((params) => Object.fromEntries(params.keys.map((key) => [key, params.get(key)]))),
    ),
    { initialValue: {} as Record<string, string | null> },
  );
  readonly paginated = computed(() =>
    contracts[this.resource.list].query.some((parameter) => parameter.name === 'page'),
  );
  readonly activeFilters = computed(
    () =>
      Object.keys(this.query()).filter(
        (key) => !['page', 'limit', 'sortBy', 'sortOrder'].includes(key),
      ).length,
  );
  readonly filterFields = computed<readonly Field[]>(() =>
    contracts[this.resource.list].query
      .filter((p) => !['page', 'limit'].includes(p.name))
      .map((p) => ({
        key: p.name,
        label: label(p.name),
        help: filterGuidance(p.name),
        kind:
          p.schema.type === 'boolean'
            ? 'boolean'
            : p.schema.enum
              ? 'select'
              : this.options()[p.name]
                ? 'select'
                : p.schema.type === 'number'
                  ? 'number'
                  : 'text',
        options:
          p.schema.enum?.map((v) => ({
            value: String(v),
            label: valueLabels[String(v)] ?? label(String(v)),
          })) ??
          (p.name === 'parentId' && p.schema.format !== 'uuid'
            ? [{ value: 'null', label: 'فقط ریشه‌ها' }, ...(this.options()[p.name] ?? [])]
            : this.options()[p.name]),
      })),
  );
  readonly operation = computed(() =>
    this.panel() === 'edit' ? this.resource.update : this.resource.create,
  );
  readonly hasPerson = computed(() =>
    editorFields(contracts[this.operation() ?? this.resource.list].body ?? {}).some(
      (field) => field.section === 'person',
    ),
  );
  readonly editFields = computed<readonly Field[]>(() =>
    editorFields(contracts[this.operation() ?? this.resource.list].body ?? {}).map((field) => {
      const name = field.key.split('.').at(-1) ?? field.key;
      const choices =
        field.enum?.map((value) => ({
          value: String(value),
          label: valueLabels[String(value)] ?? String(value),
        })) ?? this.options()[name];
      return {
        ...field,
        label: label(field.key),
        help: fieldGuidance(field.key, this.resource.key, this.resource.singular, field.schema),
        kind: choices && field.kind === 'text' ? 'select' : field.kind,
        options: choices,
        readonly:
          (this.panel() === 'edit' &&
            field.section === 'person' &&
            (!this.session.can('persons.update') || name === 'nationalCode')) ||
          (this.personFound() && field.section === 'person'),
      };
    }),
  );
  readonly tableRows = computed(() =>
    this.store.entities().map((row) => ({
      id: row.id,
      cells: this.resource.columns.map((column) => ({
        text:
          (column === 'name' && row.depth ? '— '.repeat(row.depth) : '') +
          display(readPath(row.data, column), column),
        status: column.endsWith('status') || column === 'organizationalStatus',
        direction: fieldDirection(column),
      })),
    })),
  );
  readonly panelTitle = computed(() =>
    this.panel() === 'create'
      ? 'افزودن ' + this.resource.singular
      : this.panel() === 'edit'
        ? 'ویرایش ' + this.resource.singular
        : this.panel() === 'permissions'
          ? 'مجوزهای نقش'
          : this.panel() === 'excel'
            ? 'پیش‌نمایش اکسل'
            : 'جزئیات ' + this.resource.singular,
  );
  readonly detailRows = computed(() =>
    details(this.selected()).filter(
      (item) =>
        this.resource.key !== 'users' ||
        this.session.can('persons.read') ||
        !item.key.startsWith('person.'),
    ),
  );
  readonly selectedName = computed(() =>
    display(
      readPath(this.selected(), 'name') ??
        [
          readPath(this.selected(), 'firstName') ?? readPath(this.selected(), 'person.firstName'),
          readPath(this.selected(), 'lastName') ?? readPath(this.selected(), 'person.lastName'),
        ]
          .filter(Boolean)
          .join(' '),
    ),
  );
  readonly deletedUser = computed(
    () => this.resource.key === 'users' && !!readPath(this.selected(), 'deletedAt'),
  );
  readonly read = readPath;
  constructor() {
    this.store.load(
      computed(() => ({
        ...this.query(),
        page: this.query()['page'] ?? 1,
        limit: this.query()['limit'] ?? 20,
        revision: this.session.revision(),
      })),
    );
    this.filterValues.set(this.query());
    void this.loadOptions();
  }
  can(operation?: OperationName): boolean {
    return (
      !!operation &&
      contracts[operation].permissions.every((permission) => this.session.can(permission))
    );
  }
  async loadOptions(): Promise<void> {
    try {
      this.options.set(await this.lookups.forResource(this.resource.key));
    } catch (error) {
      this.fail(error);
    }
  }
  reload(): void {
    this.store.load({
      ...this.query(),
      page: this.query()['page'] ?? 1,
      limit: this.query()['limit'] ?? 20,
    });
  }
  changeFilter(change: { key: string; value: unknown }): void {
    this.filterValues.update((v) => ({ ...v, [change.key]: change.value }));
  }
  changeValue(change: { key: string; value: unknown }): void {
    this.values.update((v) => ({ ...v, [change.key]: change.value }));
    this.fieldErrors.update((v) => ({ ...v, [change.key]: '' }));
  }
  apply(event: Event): void {
    event.preventDefault();
    const query = cleanQuery(this.filterValues(), contracts[this.resource.list].query);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...query, page: this.paginated() ? 1 : undefined },
      replaceUrl: true,
    });
  }
  clearFilters(): void {
    this.filterValues.set({});
    void this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
  }
  page(page: number): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...this.query(), page },
    });
  }
  pageSize(limit: number): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        ...this.query(),
        page: 1,
        limit,
      },
    });
  }
  create(): void {
    if (!this.can(this.resource.create)) return;
    this.error.set('');
    this.fieldErrors.set({});
    this.editorValid.set(true);
    this.personFound.set(false);
    this.values.set(formValues(this.resource.create!));
    this.original.set({});
    this.panel.set('create');
  }
  async view(id: string): Promise<void> {
    this.selectedId.set(id);
    this.panel.set('detail');
    this.error.set('');
    this.busy.set(true);
    this.confirmDelete.set(false);
    try {
      const row = this.store.entityMap()[id];
      if (this.resource.key === 'users' && readPath(row?.data, 'deletedAt')) {
        this.selected.set(row?.data ?? null);
      } else if (this.resource.detail) {
        const response = await this.api.detail(id);
        this.selected.set(readPath(response, 'data'));
      } else this.selected.set(this.store.entityMap()[id]?.data ?? null);
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }
  edit(): void {
    if (!this.can(this.resource.update)) return;
    const values = formValues(this.resource.update!, this.selected());
    this.values.set(values);
    this.original.set(values);
    this.fieldErrors.set({});
    this.editorValid.set(true);
    this.personFound.set(false);
    this.panel.set('edit');
  }
  async save(event: Event): Promise<void> {
    event.preventDefault();
    const operation = this.operation();
    if (!operation || this.busy() || !this.can(operation)) return;
    if (!this.editorValid()) {
      this.fieldErrors.set({ form: 'تاریخ نامعتبر را اصلاح کنید.' });
      return;
    }
    const body = formBody(
      operation,
      this.values(),
      this.panel() === 'edit' ? this.original() : undefined,
    );
    if (!Object.keys(body).length) {
      this.fieldErrors.set({ form: 'تغییری برای ثبت وجود ندارد.' });
      return;
    }
    const errors = validateSchema(body, contracts[operation].body ?? {});
    if (Object.keys(errors).length) {
      this.fieldErrors.set(errors);
      return;
    }
    this.busy.set(true);
    this.error.set('');
    try {
      await this.api.save(body, this.panel() === 'edit' ? this.selectedId() : undefined);
      this.close();
      this.notice.set(this.resource.singular + ' با موفقیت ذخیره شد.');
      this.reload();
    } catch (error) {
      this.fail(error);
      const mapped = appError(error);
      this.fieldErrors.set(
        Object.fromEntries(mapped.fields.map((field) => [field.field, field.message])),
      );
    } finally {
      this.busy.set(false);
    }
  }
  async remove(): Promise<void> {
    if (!this.can(this.resource.remove) || this.busy()) return;
    this.busy.set(true);
    try {
      await this.api.remove(this.selectedId());
      this.close();
      this.notice.set(this.resource.singular + ' حذف شد.');
      this.reload();
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }
  async changeStatus(): Promise<void> {
    this.busy.set(true);
    try {
      await this.gateway.call('patchApiV1AdminUsersIdStatus', {
        path: { id: this.selectedId() },
        body: { status: readPath(this.selected(), 'status') === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' },
      });
      this.close();
      this.reload();
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }
  async restore(): Promise<void> {
    this.busy.set(true);
    try {
      await this.gateway.call('postApiV1AdminUsersIdRestore', { path: { id: this.selectedId() } });
      this.close();
      this.reload();
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }
  async lookup(): Promise<void> {
    const nationalCode = String(this.values()['person.nationalCode'] ?? '');
    this.busy.set(true);
    try {
      const result = await this.gateway.call('postApiV1AdminPersonsLookup', { body: { nationalCode } });
      if (result.data.exists && result.data.person) {
        const person = result.data.person;
        this.values.update((values) => ({
          ...values,
          ...Object.fromEntries(
            Object.entries(person)
              .filter(([key]) => key !== 'id')
              .map(([key, value]) => ['person.' + key, value ?? '']),
          ),
        }));
        this.personFound.set(true);
        this.notice.set('هویت ثبت‌شده پیدا شد و بدون تغییر استفاده می‌شود.');
      } else {
        this.personFound.set(false);
        this.notice.set('شخص ثبت نشده است. اطلاعات هویتی جدید را وارد کنید.');
      }
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }
  async permissions(): Promise<void> {
    this.busy.set(true);
    try {
      const all = await this.gateway.call('getApiV1AdminPermissions', {});
      const assigned = await this.gateway.call('getApiV1AdminRolesIdPermissions', {
        path: { id: this.selectedId() },
      });
      this.permissionOptions.set(
        all.data.map((p) => ({ value: p.id, label: p.name + ' — ' + p.slug })),
      );
      const assignedIds = new Set(assigned.data.permissions.map((p) => p.id));
      this.permissionValues.set(Object.fromEntries(all.data.map((p) => [p.id, assignedIds.has(p.id)])));
      this.panel.set('permissions');
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }
  private chosenPermissions(): string[] {
    return this.permissionIds();
  }
  async savePermissions(): Promise<void> {
    this.busy.set(true);
    try {
      await this.gateway.call('postApiV1AdminRolesIdPermissions', {
        path: { id: this.selectedId() },
        body: { permissionIds: this.chosenPermissions() },
      });
      this.close();
      this.notice.set('مجوزهای نقش جایگزین شد.');
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }
  async revokePermissions(): Promise<void> {
    if (!window.confirm('مجوزهای انتخاب‌شده از نقش ' + this.selectedName() + ' حذف شوند؟')) return;
    this.busy.set(true);
    try {
      for (const permissionId of this.chosenPermissions())
        await this.gateway.call('deleteApiV1AdminRolesIdPermissionsPermissionId', {
          path: { id: this.selectedId(), permissionId },
        });
      await this.permissions();
      this.notice.set('مجوزهای انتخاب‌شده حذف شد.');
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }
  async exportRows(): Promise<void> {
    try {
      const { exportWorkbook } = await import('../../core/domain/spreadsheet');
      await exportWorkbook(
        this.resource.title,
        this.columns,
        this.tableRows().map((row) => row.cells.map((cell) => cell.text)),
      );
    } catch (error) {
      this.fail(error);
    }
  }
  readonly previewExcel = (item: NzUploadFile): boolean => {
    const file = item instanceof File ? item : item.originFileObj;
    if (!(file instanceof File)) return false;
    void this.readExcel(file);
    return false;
  };
  private async readExcel(file: File): Promise<void> {
    this.busy.set(true);
    try {
      const { previewWorkbook } = await import('../../core/domain/spreadsheet');
      this.excelRows.set((await previewWorkbook(file)).map((row) => [...row]));
      this.panel.set('excel');
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }
  close(): void {
    this.panel.set('');
    this.error.set('');
    this.confirmDelete.set(false);
    this.selected.set(null);
  }
  private fail(error: unknown): void {
    const mapped = appError(error);
    this.diagnostics.handleError(mapped);
    this.error.set(mapped.message);
  }
}
