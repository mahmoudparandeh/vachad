import type { Field } from '../fields/field';
import type { TableRow } from '../data-table/data-table';
export function buildField(overrides: Partial<Field> = {}): Field {
  return { key: 'name', label: 'نام', kind: 'text', ...overrides };
}
export function buildTableRow(overrides: Partial<TableRow> = {}): TableRow {
  return { id: 'record-21', cells: [{ text: 'شرکت آزمایشی' }], ...overrides };
}
