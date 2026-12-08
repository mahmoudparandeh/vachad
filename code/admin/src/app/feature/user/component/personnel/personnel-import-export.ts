import { toEnglishDigits } from '../../../../core/util/auth.helper';
import { persianDate } from '../../../../core/util/general-methods';
import { ImportExportData } from '../../../../pattern/export/model/import-export.model';
import type { OrganizationStatus, PersonnelStatus } from '../../model/personnel-status';
import { PersonnelView } from '../../model/personnel.model';

const personnelStatusLabels: Record<PersonnelStatus, string> = {
  UNDER_REVIEW: 'در حال بررسی',
  APPROVED: 'تأیید شده',
  REJECTED: 'رد شده',
};

function isPersonnelStatus(value: unknown): value is PersonnelStatus {
  return value === 'UNDER_REVIEW' || value === 'APPROVED' || value === 'REJECTED';
}

function importPersonnelStatus(value: unknown): PersonnelStatus | null {
  if (isPersonnelStatus(value)) return value;
  if (value === 'در حال بررسی') return 'UNDER_REVIEW';
  if (value === 'تأیید شده' || value === 'تایید شده') return 'APPROVED';
  if (value === 'رد شده') return 'REJECTED';
  return null;
}

export interface PersonnelSpreadsheetRow {
  id: string | number | null;
  name: string;
  lastName: string;
  personnelCode: string;
  mobileNumber: string;
  nationalId: string;
  status: PersonnelStatus | null;
  orgStatus: OrganizationStatus | null;
  avatar: string;
}

export function personnelImportExportData(
  rows: readonly PersonnelView[],
): ImportExportData<PersonnelSpreadsheetRow> {
  return {
    rows: rows.map((person) => ({
      id: person.id,
      name: person.name,
      lastName: person.lastName,
      personnelCode: person.personnelCode ?? '',
      mobileNumber: person.mobileNumber,
      nationalId: person.nationalId,
      status: person.status,
      orgStatus: person.orgStatus,
      avatar: person.avatar ?? '',
    })),
    columns: [
      {
        key: 'id',
        header: 'شناسه',
        type: 'number',
        validate: (value: unknown) =>
          value == null ||
          value === '' ||
          (typeof value === 'number' && Number.isSafeInteger(value) && value > 0)
            ? null
            : 'شناسه باید خالی یا عدد صحیح مثبت باشد.',
      },
      ...(
        [
          { key: 'name', header: 'نام', maximum: 255 },
          { key: 'lastName', header: 'نام خانوادگی', maximum: 100 },
          { key: 'personnelCode', header: 'کد پرسنلی', maximum: 100 },
          { key: 'mobileNumber', header: 'شماره موبایل', maximum: 30 },
        ] as const
      ).map((column) => ({
        key: column.key,
        header: column.header,
        type: 'string' as const,
        required: true,
        importFn: (value: unknown) => toEnglishDigits(String(value)).trim(),
        validate: (value: unknown) =>
          typeof value === 'string' && value.trim().length > 0 && value.length <= column.maximum
            ? null
            : `${column.header} الزامی و حداکثر ${column.maximum} نویسه است.`,
      })),
      {
        key: 'nationalId',
        header: 'کد ملی',
        type: 'string',
        required: true,
        importFn: (value: unknown) => toEnglishDigits(String(value)).trim(),
        validate: (value: unknown) =>
          typeof value === 'string' && /^[0-9]{10}$/.test(value)
            ? null
            : 'کد ملی باید ۱۰ رقم باشد.',
      },
      {
        key: 'status',
        header: 'وضعیت',
        type: 'string',
        required: true,
        exportFn: (value: unknown) => isPersonnelStatus(value) ? personnelStatusLabels[value] : '',
        importFn: importPersonnelStatus,
        validate: (value: unknown) =>
          importPersonnelStatus(value) ? null : 'وضعیت باید در حال بررسی، تأیید شده یا رد شده باشد.',
      },
      { key: 'avatar', header: 'تصویر نمایه', type: 'string' },
    ],
    exportOptions: {
      fileName: `پرسنل ${persianDate}`,
      sheetName: 'پرسنل',
      rtl: true,
      includeRowNumber: false,
    },
    importInstructions: [
      'نام، نام خانوادگی، کد پرسنلی، شماره موبایل و کد ملی الزامی هستند. وضعیت فقط در حال بررسی، تأیید شده یا رد شده است.',
      'مانند کاربران، درون‌ریزی فقط در این صفحه بررسی می‌شود؛ API ذخیره‌سازی گروهی در دسترس نیست.',
    ],
    importConfirmationNotice:
      '«درون ریزی» ردیف‌ها را فقط در این صفحه تأیید می‌کند و در سامانه ذخیره نمی‌کند.',
  };
}
