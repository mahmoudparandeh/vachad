import type { ReferenceResponseDto } from '../../../../core/api/generated-contracts';
import type { ImportExportData } from '../../../../pattern/export/model/import-export.model';

type ReferenceRow = { name: string; status: boolean; parentId: string | null };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function referenceSpreadsheet(label: string, rows: ReferenceResponseDto[]): ImportExportData<ReferenceRow> {
  return {
    rows: rows.map(({ name, status, parentId }) => ({ name, status, parentId })),
    exportOptions: { fileName: label, sheetName: label, rtl: true, includeRowNumber: false },
    importInstructions: ['نام ۱ تا ۱۲۰ نویسه است؛ وضعیت فعال یا غیرفعال و والد شناسه UUID یا خالی است.'],
    importConfirmationNotice: 'درون‌ریزی فقط پیش‌نمایش و بررسی محلی است؛ هیچ ردیفی در سرور ذخیره نمی‌شود.',
    columns: [
      { key: 'name', header: 'نام', type: 'string', required: true, validate: (value: unknown) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 120 ? null : 'نام باید ۱ تا ۱۲۰ نویسه داشته باشد.' },
      { key: 'status', header: 'وضعیت', type: 'string', required: true, exportFn: (value: unknown) => value ? 'فعال' : 'غیرفعال', importFn: (value: unknown) => value === 'فعال' || value === 'true' ? true : value === 'غیرفعال' || value === 'false' ? false : value, validate: (value: unknown) => typeof value === 'boolean' ? null : 'وضعیت باید فعال یا غیرفعال باشد.' },
      { key: 'parentId', header: 'شناسه والد', type: 'string', importFn: (value: unknown) => String(value ?? '').trim() || null, validate: (value: unknown) => value === null || typeof value === 'string' && uuid.test(value) ? null : 'شناسه والد باید UUID معتبر یا خالی باشد.' },
    ],
  };
}
