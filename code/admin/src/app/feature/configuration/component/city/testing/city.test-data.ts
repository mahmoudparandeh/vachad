import type { CityView } from '../../../model/city.model';
import { CityStatus } from '../../../model/city.enum';
import type { Pagination } from '../../../../../core/model/pagination';
import type { HierarchicalSpreadsheetRow } from '../../configuration-import-export';
import type { ExcelImportResult } from '../../../../../pattern/export/service/export';

export function buildCityFields(overrides: Partial<HierarchicalSpreadsheetRow> = {}): HierarchicalSpreadsheetRow { return { name: 'شیراز', status: 1, parentId: null, ...overrides }; }
export function buildCityPage(rows: CityView[] = [{ id: '01900000-0000-4000-8000-000000000101', name: 'شیراز', status: CityStatus.Active, parentId: null, parent: null, createdAt: '2026-12-07', updatedAt: null }]): Pagination<CityView> {
  return { data: rows, meta: { total: rows.length, perPage: 20, currentPage: 1, lastPage: 1, firstPage: 1, firstPageUrl: '', lastPageUrl: '', nextPageUrl: '', previousPageUrl: null } };
}
export function buildCityImportResult(rows: HierarchicalSpreadsheetRow[] = [buildCityFields({ name: 'بوشهر', status: 2, parentId: 22 })]): ExcelImportResult<HierarchicalSpreadsheetRow> { return { data: rows, errors: [], missingColumns: [], totalRows: rows.length }; }
export function buildCityFileForRow(overrides: Partial<HierarchicalSpreadsheetRow> = {}): File { const row = buildCityFields(overrides); return new File([`نام,وضعیت,شناسه والد\n${row.name},${row.status},${row.parentId ?? ''}`], 'cities.csv', { type: 'text/csv' }); }
export function buildCityFile(): File { return buildCityFileForRow(); }
