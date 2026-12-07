import { persianDate } from '../../../core/util/general-methods';
import type { ImportExportData } from '../../../pattern/export/model/import-export.model';
import type { ExcelColumn } from '../../../pattern/export/service/export';
import type { UserDto } from '../model/user.model';

export interface HierarchicalSpreadsheetRow {
  name: string;
  status: number;
  parentId: number | null;
  parent?: { name: string } | null;
}

export interface UserSpreadsheetRow {
  id: string | number | null;
  name: string;
  mobileNumber: string;
  isAdmin: boolean;
  nationalId: string;
  company: string;
  roles: string;
  avatar: string;
}

export interface RoleSpreadsheetRow {
  name: string;
  status: number;
  permissionIds: string;
}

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

function statusColumn<T extends { status: number }>(): ExcelColumn<T> {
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

function userNameColumn(): ExcelColumn<UserSpreadsheetRow> {
  return {
    key: 'name',
    header: 'نام',
    type: 'string',
    required: true,
    importErrorMessage: 'نام باید بین ۱ تا ۲۵۵ نویسه باشد.',
    validate: (value: unknown) =>
      typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 255
        ? null
        : 'نام باید بین ۱ تا ۲۵۵ نویسه باشد.',
  };
}

function userStatusColumn(): ExcelColumn<UserSpreadsheetRow> {
  return {
    key: 'status',
    header: 'وضعیت',
    type: 'string',
    required: true,
    importErrorMessage: 'وضعیت باید فعال، غیر فعال یا عدد ۱ یا ۲ باشد.',
    exportFn: (value: unknown) => statusLabel(value),
    previewFn: (value: unknown) =>
      typeof value === 'number' ? `${statusLabel(value)} (${value.toLocaleString('fa-IR')})` : '—',
    importFn: (value: unknown) => statusValue(value),
    validate: (value: unknown) =>
      value === 1 || value === 2 ? null : 'وضعیت باید فعال، غیر فعال یا عدد ۱ یا ۲ باشد.',
  };
}

function userMobileNumberColumn(): ExcelColumn<UserSpreadsheetRow> {
  return {
    key: 'mobileNumber',
    header: 'شماره موبایل',
    type: 'string',
    required: true,
    importErrorMessage: 'شماره موبایل الزامی و حداکثر ۳۰ نویسه است.',
    importFn: (value: unknown) => normalizeDigits(String(value)).trim(),
    validate: (value: unknown) =>
      typeof value === 'string' && value.length > 0 && value.length <= 30
        ? null
        : 'شماره موبایل الزامی و حداکثر ۳۰ نویسه است.',
  };
}

export function hierarchicalImportExportData(
  entity: 'user',
  rows: readonly UserDto[],
): ImportExportData<UserSpreadsheetRow>;

export function hierarchicalImportExportData(
  ...[entity, rows]: [entity: 'user', rows: readonly UserDto[]]
): ImportExportData<UserSpreadsheetRow> {
  const metadata = {
    user: { fileName: 'کاربران', sheetName: 'کاربران' },
  }[entity];
  const exportOptions = {
    fileName: `${metadata.fileName} ${persianDate}`,
    sheetName: metadata.sheetName,
    rtl: true,
    includeRowNumber: false,
  };

  return {
    importInstructions: [
      'نام: الزامی و حداکثر ۲۵۵ نویسه؛ شماره موبایل: الزامی و حداکثر ۳۰ نویسه؛ وضعیت: ۱: فعال، ۲: غیر فعال.',
      'این بخش درون‌ریزی را فقط در این صفحه بررسی می‌کند؛ برای ذخیره‌سازی گروهی کاربران، API درون‌ریزی در دسترس نیست.',
    ],
    importConfirmationNotice,
    rows: rows.map((user) => ({
      id: user.id,
      name: user.name,
      isAdmin: user.isAdmin ?? false,
      mobileNumber: user.mobileNumber,
      nationalId: user.nationalId ?? '',
      company: user.company?.name ?? '',
      roles: user.roles.map((role) => role.name).join('، '),
      avatar: user.avatar ?? '',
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
          value === null || (typeof value === 'number' && Number.isSafeInteger(value) && value > 0)
            ? null
            : 'شناسه باید خالی یا یک عدد صحیح مثبت باشد.',
      },
      userNameColumn(),
      userMobileNumberColumn(),
      userStatusColumn(),
      { key: 'nationalId', header: 'کد ملی', type: 'string' },
      { key: 'company', header: 'شرکت', type: 'string' },
      { key: 'roles', header: 'نقش', type: 'string' },
      { key: 'avatar', header: 'تصویر نمایه', type: 'string' },
    ],
    exportOptions,
  };
}
