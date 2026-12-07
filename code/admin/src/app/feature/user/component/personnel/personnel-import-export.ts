import { toEnglishDigits } from '../../../../core/util/auth.helper';
import { persianDate } from '../../../../core/util/general-methods';
import { ImportExportData } from '../../../../pattern/export/model/import-export.model';
import { OrganizationStatus, PersonnelStatus } from '../../model/personnel.enum';
import { PersonnelDto } from '../../model/personnel.model';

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
  rows: readonly PersonnelDto[],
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
        exportFn: (value: unknown) => (value === 1 ? 'فعال' : value === 2 ? 'غیرفعال' : ''),
        importFn: (value: unknown) =>
          value === 'فعال'
            ? 1
            : value === 'غیرفعال' || value === 'غیر فعال'
              ? 2
              : Number(toEnglishDigits(String(value))),
        validate: (value: unknown) =>
          value === 1 || value === 2 ? null : 'وضعیت باید فعال، غیرفعال یا عدد ۱ یا ۲ باشد.',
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
      'نام، نام خانوادگی، کد پرسنلی، شماره موبایل و کد ملی الزامی هستند. وضعیت: ۱ فعال و ۲ غیرفعال.',
      'مانند کاربران، درون‌ریزی فقط در این صفحه بررسی می‌شود؛ API ذخیره‌سازی گروهی در دسترس نیست.',
    ],
    importConfirmationNotice:
      '«درون ریزی» ردیف‌ها را فقط در این صفحه تأیید می‌کند و در سامانه ذخیره نمی‌کند.',
  };
}
