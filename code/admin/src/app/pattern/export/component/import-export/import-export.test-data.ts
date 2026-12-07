import { ImportExportData } from '../../model/import-export.model';
import { ExcelImportError, ExcelImportResult } from '../../service/export';

export interface Row {
  name: string;
}

export function buildRow(): Row {
  return { name: 'نمونه' };
}

export function buildModalData(
  overrides: Partial<ImportExportData<Row>> = {},
): ImportExportData<Row> {
  return {
    columns: [{ key: 'name', header: 'نام', required: true }],
    rows: [buildRow()],
    ...overrides,
  };
}

export function buildFile(name = 'اطلاعات.csv', content: BlobPart = 'نام\nنمونه'): File {
  return new File([content], name, { type: 'text/csv' });
}

export function buildImportResult(
  overrides: Partial<ExcelImportResult<Row>> = {},
): ExcelImportResult<Row> {
  return { data: [buildRow()], errors: [], missingColumns: [], totalRows: 1, ...overrides };
}

export function buildRowError(overrides: Partial<ExcelImportError> = {}): ExcelImportError {
  return { row: 3, column: 'نام', message: 'Required value is missing', ...overrides };
}

export function buildRowErrors(count: number): ExcelImportError[] {
  return Array.from({ length: count }, (_, index) => buildRowError({ row: index + 2 }));
}

export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}
