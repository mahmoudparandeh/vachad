import { personnelImportExportData } from './personnel-import-export';
import type { PersonnelSpreadsheetRow } from './personnel-import-export';

function buildPersonnelSpreadsheetRow(): PersonnelSpreadsheetRow {
  return { id: null, name: 'نام', lastName: 'آزمایشی', personnelCode: 'EMP-001', mobileNumber: '09120000000', nationalId: '0012345679', status: 'UNDER_REVIEW', orgStatus: 'APPROVED', avatar: '' };
}

describe('personnel spreadsheet status contract', () => {
  const statusColumn = personnelImportExportData([]).columns.find(column => column.key === 'status');

  it('round-trips only the three backend personnel review statuses', () => {
    expect(statusColumn?.exportFn?.('UNDER_REVIEW', buildPersonnelSpreadsheetRow())).toBe('در حال بررسی');
    expect(statusColumn?.importFn?.('تأیید شده', {})).toBe('APPROVED');
    expect(statusColumn?.importFn?.('REJECTED', {})).toBe('REJECTED');
    expect(statusColumn?.importFn?.('فعال', {})).toBeNull();
    expect(statusColumn?.validate?.('INACTIVE', {})).toContain('وضعیت');
  });
});
