import { Injectable } from '@angular/core';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type ExcelCellType = 'string' | 'number' | 'boolean' | 'date';

export type ExcelCellValue = string | number | boolean | Date | null | undefined;
export interface ExcelColumn<T = unknown> {
  /** Property path on the row object. Dot notation supported: 'parent.name' */
  key: string;
  /** Header text shown in the Excel file (also used to match columns on import) */
  header: string;
  /** Used to coerce values on import. Default: 'string' */
  type?: ExcelCellType;
  /** Column width in characters (export). Auto-calculated if omitted */
  width?: number;
  /** Import: fail the row if the cell is empty */
  required?: boolean;
  /** Export: transform the value before it is written (e.g. enum -> label) */
  exportFn?: (value: unknown, row: T) => ExcelCellValue;
  /** Import: transform the (already coerced) value (e.g. label -> enum) */
  importFn?: (value: ExcelCellValue, rawRow: Record<string, unknown>) => unknown;
  /** Import: return an error message, or null when valid */
  validate?: (value: unknown, row: Partial<T>) => string | null;
  /** Static, user-facing guidance; never include imported values or exception details. */
  importErrorMessage?: string;
  /** Previously documented/exported header names accepted on import. */
  importAliases?: readonly string[];
  /** Preview only: display a readable value without changing the imported row. */
  previewFn?: (value: unknown, row: T) => string;
}

export interface ExcelExportOptions {
  fileName?: string; // without extension
  sheetName?: string;
  /** Right-to-left sheet (Persian / Arabic) */
  rtl?: boolean;
  /** Prepend a running number column */
  includeRowNumber?: boolean;
  rowNumberHeader?: string;
}

export interface ExcelImportOptions {
  /** Defaults to the first sheet */
  sheetName?: string;
  /** Max allowed file size in MB. Default: 10 */
  maxFileSizeMb?: number;
  /** Max number of data rows. Default: 10_000 */
  maxRows?: number;
}

export interface ExcelImportError {
  /** Excel row number (1-based, header = 1) */
  row: number;
  column?: string;
  message: string;
}

export interface ExcelImportResult<T> {
  /** Valid rows only */
  data: T[];
  /** Per-row / per-cell problems */
  errors: ExcelImportError[];
  /** Headers expected but not found in the file. If non-empty, no rows are parsed */
  missingColumns: string[];
  /** Non-empty data rows found in the sheet */
  totalRows: number;
}

/* ------------------------------------------------------------------ */
/* Service                                                             */
/* ------------------------------------------------------------------ */

@Injectable({ providedIn: 'root' })
export class ExcelService {
  private readonly ALLOWED_EXT = ['.xlsx', '.xls', '.csv'];

  /* ------------------------------- EXPORT ------------------------------- */

  /** Export any list to an .xlsx file and trigger the browser download. */
  async exportToExcel<T>(
    rows: readonly T[],
    columns: ExcelColumn<T>[],
    options: ExcelExportOptions = {},
  ): Promise<void> {
    const XLSX = await import('xlsx');
    const {
      fileName = 'export',
      sheetName = 'Sheet1',
      rtl = false,
      includeRowNumber = false,
      rowNumberHeader = '#',
    } = options;

    const headers = columns.map((c) => c.header);
    if (includeRowNumber) headers.unshift(rowNumberHeader);

    const body = rows.map((row, i) => {
      const cells = columns.map((c) => {
        const raw = this.getByPath(row, c.key);
        const value = c.exportFn ? c.exportFn(raw, row) : raw;
        return value ?? '';
      });
      if (includeRowNumber) cells.unshift(i + 1);
      return cells;
    });

    const aoa = [headers, ...body];
    const ws = XLSX.utils.aoa_to_sheet(aoa, { cellDates: true });

    // column widths
    const widths = headers.map((h, colIdx) => {
      const colDef = includeRowNumber ? columns[colIdx - 1] : columns[colIdx];
      if (colDef?.width) return { wch: colDef.width };
      const maxLen = aoa.reduce((max, r) => {
        const len = String(r[colIdx] ?? '').length;
        return len > max ? len : max;
      }, h.length);
      return { wch: Math.min(Math.max(maxLen + 2, 10), 50) };
    });
    ws['!cols'] = widths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, this.safeSheetName(sheetName));
    if (rtl) wb.Workbook = { Views: [{ RTL: true }] };

    XLSX.writeFile(wb, `${fileName}.xlsx`);
  }

  /** Download an empty file containing only the headers (for users to fill in). */
  downloadTemplate<T>(columns: ExcelColumn<T>[], options: ExcelExportOptions = {}): Promise<void> {
    return this.exportToExcel<T>([], columns, {
      ...options,
      fileName: options.fileName ?? 'template',
      includeRowNumber: false,
    });
  }

  /* ------------------------------- IMPORT ------------------------------- */

  /**
   * Read an Excel/CSV file and map it to typed objects using the column config.
   * Columns are matched by header text, so column order in the file doesn't matter.
   */
  async importFromExcel<T = Record<string, unknown>>(
    file: File,
    columns: ExcelColumn<T>[],
    options: ExcelImportOptions = {},
    onReadProgress?: (percent: number) => void,
  ): Promise<ExcelImportResult<T>> {
    const { sheetName, maxFileSizeMb = 10, maxRows = 10_000 } = options;

    const lower = file.name.toLowerCase();
    if (!this.ALLOWED_EXT.some((ext) => lower.endsWith(ext))) {
      throw new Error('Unsupported file type. Use .xlsx, .xls or .csv');
    }
    if (file.size > maxFileSizeMb * 1024 * 1024) {
      throw new Error(`File is larger than ${maxFileSizeMb} MB`);
    }

    // Progress is local byte reading, never an HTTP upload. Keep existing callers unchanged.
    const buffer = onReadProgress
      ? await this.readFile(file, onReadProgress)
      : await file.arrayBuffer();
    if (onReadProgress) {
      // Yield a paint before synchronous XLSX parsing; parsing has no measurable byte progress.
      await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
    }
    const XLSX = await import('xlsx');
    const wb = XLSX.read(buffer, {
      type: 'array',
      cellDates: true,
      // CSV inference otherwise drops leading zeroes (e.g. phone numbers) and UTF-8 headers.
      ...(lower.endsWith('.csv') ? { raw: true, codepage: 65001 } : {}),
    });

    const ws = wb.Sheets[sheetName ?? wb.SheetNames[0]];
    if (!ws) throw new Error('Sheet not found in the file');

    // blankrows: true keeps Excel row numbers aligned with array indexes
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      defval: null,
      blankrows: true,
      raw: true,
    });

    const result: ExcelImportResult<T> = { data: [], errors: [], missingColumns: [], totalRows: 0 };
    if (!matrix.length) return result;

    // map header text -> column index
    const headerRow = matrix[0].map((h) => this.normalizeHeader(h));
    const colIndex = new Map<ExcelColumn<T>, number>();
    for (const col of columns) {
      const acceptedHeaders = [col.header, ...(col.importAliases ?? [])].map((header) =>
        this.normalizeHeader(header),
      );
      const idx = headerRow.findIndex((header) => acceptedHeaders.includes(header));
      if (idx === -1) result.missingColumns.push(col.header);
      else colIndex.set(col, idx);
    }
    if (result.missingColumns.length) return result;

    for (let r = 1; r < matrix.length; r++) {
      const cells = matrix[r];
      if (!cells || cells.every((c) => c === null || c === '' || c === undefined)) continue;

      result.totalRows++;
      if (result.totalRows > maxRows) {
        throw new Error(`File has more than ${maxRows} rows`);
      }

      const excelRow = r + 1;
      const item: Record<string, unknown> = {};
      const rawRow: Record<string, unknown> = {};
      let rowHasError = false;

      for (const col of columns) {
        const raw = cells[colIndex.get(col)!];
        rawRow[col.header] = raw;

        try {
          let value: unknown = this.coerce(raw, col.type ?? 'string');

          if (col.required && (value === null || value === '')) {
            throw new Error('Required value is missing');
          }
          if (col.importFn && value !== null) value = col.importFn(this.coerce(raw, col.type ?? 'string'), rawRow);

          this.setByPath(item, col.key, value);

          const validationError = col.validate?.(value, item as Partial<T>);
          if (validationError) throw new Error(validationError);
        } catch (e) {
          rowHasError = true;
          result.errors.push({
            row: excelRow,
            column: col.header,
            message: e instanceof Error ? e.message : String(e),
          });
        }
      }

      if (!rowHasError) result.data.push(item as T);
    }

    return result;
  }

  /* ------------------------------ INTERNALS ----------------------------- */

  private readFile(file: File, onProgress: (percent: number) => void): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          onProgress(Math.min(100, Math.max(0, Math.floor((event.loaded / event.total) * 100))));
        }
      };
      reader.onload = () => {
        if (!(reader.result instanceof ArrayBuffer)) {
          reject(new Error('Could not read the file'));
          return;
        }
        onProgress(100);
        resolve(reader.result);
      };
      reader.onerror = () => reject(new Error('Could not read the file'));
      reader.onabort = () => reject(new Error('File reading was interrupted'));
      reader.readAsArrayBuffer(file);
    });
  }

  private coerce(value: unknown, type: ExcelCellType): ExcelCellValue {
    if (value === null || value === undefined || value === '') return null;

    switch (type) {
      case 'number': {
        const cleaned = this.toLatinDigits(String(value)).replace(/[,٬\s]/g, '');
        if (!cleaned) return null;
        const n = Number(cleaned);
        if (!Number.isFinite(n)) throw new Error(`"${value}" is not a valid number`);
        return n;
      }
      case 'boolean': {
        if (typeof value === 'boolean') return value;
        const s = this.toLatinDigits(String(value)).trim().toLowerCase();
        if (['true', '1', 'yes', 'y', 'بله', 'فعال'].includes(s)) return true;
        if (['false', '0', 'no', 'n', 'خیر', 'غیرفعال'].includes(s)) return false;
        throw new Error(`"${value}" is not a valid yes/no value`);
      }
      case 'date': {
        const d = value instanceof Date ? value : new Date(this.toLatinDigits(String(value)));
        if (Number.isNaN(d.getTime())) throw new Error(`"${value}" is not a valid date`);
        return d;
      }
      default:
        return String(value).trim(); // strings are kept as typed (digits not converted)
    }
  }

  /** Persian (۰-۹) and Arabic-Indic (٠-٩) digits -> latin */
  private toLatinDigits(s: string): string {
    return s
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  }

  /** Trim, collapse spaces, unify Arabic/Persian letter variants, lowercase */
  private normalizeHeader(h: unknown): string {
    return String(h ?? '')
      .replace(/ي/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/\u200c/g, ' ') // ZWNJ -> space
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  private safeSheetName(name: string): string {
    return name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Sheet1';
  }

  private getByPath(obj: unknown, path: string): unknown {
    return path.split('.').reduce<unknown>((value, key) =>
      value !== null && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined, obj);
  }

  private setByPath(obj: Record<string, unknown>, path: string, value: unknown): void {
    const keys = path.split('.');
    let cur = obj;
    for (let i = 0; i < keys.length - 1; i++) {
      const child = cur[keys[i]] ??= {};
      if (typeof child !== 'object' || child === null) throw new Error('Invalid nested column path');
      cur = child as Record<string, unknown>;
    }
    cur[keys[keys.length - 1]] = value;
  }
}
