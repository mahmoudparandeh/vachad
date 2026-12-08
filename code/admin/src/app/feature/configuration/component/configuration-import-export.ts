import { persianDate } from '../../../core/util/general-methods';
import type { ImportExportData } from '../../../pattern/export/model/import-export.model';
import type { ExcelColumn } from '../../../pattern/export/service/export';
import type { CityView } from '../model/city.model';
import type { CompanyView, CompanyLevelType } from '../model/company.model';
import type { FieldView } from '../model/field.model';
import type { PositionView } from '../model/post.model';
import type { RoleView } from '../model/role.model';
import type { UnitView } from '../model/unit.model';

export interface HierarchicalSpreadsheetRow {
  name: string;
  status: number;
  parentId: string | number | null;
  parent?: { name: string } | null;
}

export interface CompanySpreadsheetRow {
  id: string | number | null;
  name: string;
  phoneNumber: string;
  status: number;
  type: CompanyLevelType;
  parentId: string | number | null;
  parent?: { name: string } | null;
}

export interface RoleSpreadsheetRow {
  name: string;
  status: number | undefined;
  permissionIds: string;
}

type HierarchicalEntity = 'city' | 'unit' | 'post' | 'field';

type HierarchicalDto = Pick<
  CityView | UnitView | PositionView | FieldView,
  'id' | 'name' | 'status' | 'parentId' | 'parent'
>;

function normalizeDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

function statusValue(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  switch (value.trim()) {
    case 'فعال':
      return 1;
    case 'غیر فعال':
    case 'غیرفعال':
      return 2;
    case 'حذف شده':
      return 3;
    default: {
      const digits = normalizeDigits(value).replace(/[,٬\s]/g, '');
      const number = Number(digits);
      return digits && Number.isSafeInteger(number) ? number : value;
    }
  }
}

function statusLabel(value: unknown): string {
  switch (value) {
    case 1:
      return 'فعال';
    case 2:
      return 'غیر فعال';
    case 3:
      return 'حذف شده';
    default:
      return '';
  }
}

export function localImportConfirmationMessage(count: number, entity: string): string {
  return `${count.toLocaleString('fa-IR')} ردیف ${entity} فقط در این صفحه تأیید شد؛ اطلاعات در سامانه ذخیره نشد.`;
}

const importConfirmationNotice =
  '«درون ریزی» ردیف‌ها را فقط در این صفحه تأیید می‌کند و در سامانه ذخیره نمی‌کند.';

const hierarchicalImportInstructions = [
  'نام: ۲ تا ۱۵۰ نویسه؛ وضعیت: ۱: فعال، ۲: غیر فعال، ۳: حذف شده. نام و وضعیت الزامی هستند.',
  'والد: شناسهٔ مثبت، نام یکتای والد موجود در داده‌های بارگذاری‌شده یا خالی (بدون والد). عنوان قدیمی «شناسه والد» نیز پذیرفته می‌شود.',
];

const companyImportInstructions = [
  'نام: ۱ تا ۲۵۵ نویسه؛ شماره تماس: الزامی و حداکثر ۵۰ نویسه، با قالب Text برای حفظ صفر ابتدایی؛ سلول عددی شماره تماس پذیرفته نمی‌شود. وضعیت: ۱: فعال، ۲: غیر فعال، ۳: حذف شده؛ نوع سطح: ۱ تا ۴.',
  'شناسه اختیاری و در صورت ورود عدد صحیح مثبت است. والد برای سطح ۱ باید خالی و برای سطح‌های ۲ تا ۴ باید شناسهٔ مثبت یا نام یکتای والد موجود در داده‌های بارگذاری‌شده باشد. عنوان قدیمی «شناسه والد» نیز پذیرفته می‌شود.',
];

function nameColumn<T extends { name: string }>(maximumLength: number): ExcelColumn<T> {
  return {
    key: 'name',
    header: 'نام',
    type: 'string',
    required: true,
    importErrorMessage: `نام باید بین ۲ تا ${maximumLength} نویسه باشد.`,
    validate: (value: unknown) =>
      typeof value === 'string' && value.trim().length >= 2 && value.trim().length <= maximumLength
        ? null
        : `نام باید بین ۲ تا ${maximumLength} نویسه باشد.`,
  };
}

function statusColumn<T extends { status: number | undefined }>(): ExcelColumn<T> {
  return {
    key: 'status',
    header: 'وضعیت',
    type: 'string',
    required: true,
    importErrorMessage: 'وضعیت باید فعال، غیر فعال، حذف شده یا عدد ۱، ۲ یا ۳ باشد.',
    exportFn: (value: unknown) => statusLabel(value),
    previewFn: (value: unknown) =>
      typeof value === 'number' ? `${statusLabel(value)} (${value.toLocaleString('fa-IR')})` : '—',
    importFn: (value: unknown) => statusValue(value),
    validate: (value: unknown) =>
      value === 1 || value === 2 || value === 3
        ? null
        : 'وضعیت باید فعال، غیر فعال، حذف شده یا عدد ۱، ۲ یا ۳ باشد.',
  };
}

function parentColumn<T extends { parentId: string | number | null; parent?: { name: string } | null }>(
  rows: readonly ({ id: string | number; name: string } & {
    parent?: { id: string | number; name: string } | null;
  })[],
): ExcelColumn<T> {
  const idsByName = new Map<string, Set<string | number>>();
  const normalizeName = (value: string) =>
    value
      .replace(/ي/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/[\s\u200c]+/g, ' ')
      .trim();
  const remember = (id: string | number, name: string) => {
    const key = normalizeName(name);
    const ids = idsByName.get(key) ?? new Set<string | number>();
    ids.add(id);
    idsByName.set(key, ids);
  };
  for (const row of rows) {
    remember(row.id, row.name);
    if (row.parent) remember(row.parent.id, row.parent.name);
  }
  return {
    key: 'parentId',
    header: 'والد',
    importAliases: ['شناسه والد'],
    type: 'string',
    exportFn: (_value: unknown, row: T) => {
      const name = row.parent?.name;
      // Keep readable names when unambiguous; IDs preserve round trips for duplicate names.
      return name && name.trim() !== '-' && idsByName.get(normalizeName(name))?.size === 1
        ? name
        : (row.parentId ?? '');
    },
    importErrorMessage:
      'والد باید خالی، شناسهٔ عددی مثبت یا نام یکتای یک والد موجود در اطلاعات این بخش باشد. برای نام تکراری یا ناشناخته، شناسه را وارد کنید.',
    importFn: (value: unknown) => {
      const text = String(value).trim();
      if (!text || text === '-') return null;
      const ids = idsByName.get(normalizeName(text));
      if (ids?.size === 1) return ids.values().next().value;
      if (ids?.size) throw new Error('Ambiguous parent name');
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text)) return text;
      const id = Number(normalizeDigits(text));
      if (Number.isSafeInteger(id) && id > 0) return id;
      throw new Error('Unknown parent reference');
    },
    validate: (value: unknown) =>
      value === null || (typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) || (typeof value === 'number' && Number.isSafeInteger(value) && value > 0)
        ? null
        : 'Invalid parent reference',
  };
}

export function hierarchicalImportExportData(
  entity: 'company',
  rows: readonly CompanyView[],
): ImportExportData<CompanySpreadsheetRow>;
export function hierarchicalImportExportData(
  entity: 'role',
  rows: readonly RoleView[],
): ImportExportData<RoleSpreadsheetRow>;
export function hierarchicalImportExportData(
  entity: HierarchicalEntity,
  rows: readonly HierarchicalDto[],
): ImportExportData<HierarchicalSpreadsheetRow>;
export function hierarchicalImportExportData(
  ...[entity, rows]:
    | [entity: 'company', rows: readonly CompanyView[]]
    | [entity: 'role', rows: readonly RoleView[]]
    | [entity: HierarchicalEntity, rows: readonly HierarchicalDto[]]
):
  | ImportExportData<CompanySpreadsheetRow>
  | ImportExportData<RoleSpreadsheetRow>
  | ImportExportData<HierarchicalSpreadsheetRow> {
  const metadata = {
    city: { fileName: 'شهرها', sheetName: 'شهرها' },
    company: { fileName: 'شرکت‌ها', sheetName: 'شرکت‌ها' },
    unit: { fileName: 'واحدها', sheetName: 'واحدها' },
    post: { fileName: 'سمت‌ها', sheetName: 'سمت‌ها' },
    field: { fileName: 'رشته‌ها', sheetName: 'رشته‌ها' },
    role: { fileName: 'نقش‌ها', sheetName: 'نقش‌ها' },
  }[entity];
  const exportOptions = {
    fileName: `${metadata.fileName} ${persianDate}`,
    sheetName: metadata.sheetName,
    rtl: true,
    includeRowNumber: false,
  };

  if (entity === 'company') {
    return {
      importInstructions: companyImportInstructions,
      importConfirmationNotice,
      rows: rows.map((company) => ({
        id: company.id,
        name: company.name,
        phoneNumber: String(company.phoneNumber ?? ''),
        status: company.status,
        type: company.type,
        parentId: company.parent?.id ?? company.parentId ?? null,
        parent: company.parent ?? null,
      })),
      columns: [
        {
          key: 'id',
          header: 'شناسه',
          type: 'number',
          importErrorMessage: 'شناسه باید خالی یا یک عدد صحیح مثبت باشد.',
          importFn: (value: unknown, rawRow: Record<string, unknown>) => {
            const raw = rawRow['شناسه'];
            return typeof raw === 'string' && !raw.trim() ? null : value;
          },
          validate: (value: unknown) =>
            value === null ||
            (typeof value === 'number' && Number.isSafeInteger(value) && value > 0)
              ? null
              : 'شناسه باید خالی یا یک عدد صحیح مثبت باشد.',
        },
        {
          key: 'name',
          header: 'نام',
          type: 'string',
          required: true,
          importErrorMessage: 'نام شرکت باید بین ۱ تا ۲۵۵ نویسه باشد.',
          validate: (value: unknown) =>
            typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 255
              ? null
              : 'نام شرکت باید بین ۱ تا ۲۵۵ نویسه باشد.',
        },
        {
          key: 'phoneNumber',
          header: 'شماره تماس',
          type: 'string',
          required: true,
          importErrorMessage:
            'شماره تماس را با قالب Text و با حفظ صفر ابتدایی وارد کنید؛ شماره باید معتبر و حداکثر ۵۰ نویسه باشد.',
          importFn: (value: unknown, rawRow: Record<string, unknown>) => {
            if (typeof rawRow['شماره تماس'] === 'number') {
              throw new Error(
                'شماره تماس باید با قالب Text وارد شود؛ برای حفظ صفر ابتدایی، شماره را پس از تغییر قالب دوباره وارد کنید.',
              );
            }
            return normalizeDigits(String(value)).trim();
          },
          validate: (value: unknown) =>
            typeof value === 'string' && value.length <= 50 && /^\+?[\d\s-]{7,}$/.test(value)
              ? null
              : 'شماره تماس باید معتبر و حداکثر ۵۰ نویسه باشد.',
        },
        statusColumn<CompanySpreadsheetRow>(),
        {
          key: 'type',
          header: 'نوع سطح',
          type: 'number',
          required: true,
          importErrorMessage: 'نوع سطح باید عدد ۱، ۲، ۳ یا ۴ باشد.',
          validate: (value: unknown) =>
            value === 1 || value === 2 || value === 3 || value === 4
              ? null
              : 'نوع سطح باید عدد ۱، ۲، ۳ یا ۴ باشد.',
        },
        {
          ...parentColumn<CompanySpreadsheetRow>(rows),
          importErrorMessage:
            'برای سطح ۱، والد را خالی بگذارید. برای سطح‌های ۲ تا ۴، شناسهٔ مثبت یا نام یکتای والد موجود در اطلاعات این بخش را وارد کنید.',
          validate: (value: unknown, row: Partial<CompanySpreadsheetRow>) => {
            if (row.type === 1) {
              return value === null ? null : 'شناسه والد برای سطح ۱ باید خالی باشد.';
            }
            return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
              ? null
              : 'شناسه والد برای سطح‌های ۲ تا ۴ باید یک عدد صحیح مثبت باشد.';
          },
        },
      ],
      exportOptions,
    };
  }

  if (entity === 'role') {
    return {
      rows: rows.map((role) => ({
        name: role.name,
        status: role.status,
        permissionIds: role.permissions.map(({ id }) => id).join(', '),
      })),
      columns: [nameColumn<RoleSpreadsheetRow>(100), statusColumn<RoleSpreadsheetRow>()],
      exportOptions,
    };
  }

  return {
    importInstructions: hierarchicalImportInstructions,
    importConfirmationNotice,
    rows: rows.map(({ name, status, parentId, parent }) => ({
      name,
      status,
      parentId: parent?.id ?? parentId ?? null,
      parent: parent ? { name: parent.name } : null,
    })),
    columns: [
      nameColumn<HierarchicalSpreadsheetRow>(150),
      statusColumn<HierarchicalSpreadsheetRow>(),
      parentColumn<HierarchicalSpreadsheetRow>(rows),
    ],
    exportOptions,
  };
}
