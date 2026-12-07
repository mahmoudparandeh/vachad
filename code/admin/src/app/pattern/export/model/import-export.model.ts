import type {
  ExcelColumn,
  ExcelExportOptions,
  ExcelImportOptions,
  ExcelImportResult,
} from '../service/export';

export interface ImportExportData<T> {
  columns: ExcelColumn<T>[];
  rows?: readonly T[];
  exportOptions?: ExcelExportOptions;
  importOptions?: ExcelImportOptions;
  importInstructions?: readonly string[];
  importConfirmationNotice?: string;
}

export type ImportExportResult<T> =
  { action: 'import'; result: ExcelImportResult<T> } | { action: 'export' };
