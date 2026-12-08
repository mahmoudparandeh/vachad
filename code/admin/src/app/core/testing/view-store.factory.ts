import type { BaseSearchRequest } from '../model/base';
import type { PaginationMeta } from '../model/pagination';
import { buildReference } from './reference.factory';

export const buildViewQuery = (overrides: Partial<BaseSearchRequest> = {}): BaseSearchRequest => ({ page: 1, limit: 20, ...overrides });
export const buildViewMeta = (overrides: Partial<PaginationMeta> = {}): PaginationMeta => ({
  total: 1, perPage: 20, currentPage: 1, lastPage: 1, firstPage: 1,
  firstPageUrl: '', lastPageUrl: '', nextPageUrl: '', previousPageUrl: null, ...overrides,
});
export const buildViewPage = (data = [buildReference()], meta = buildViewMeta()) => ({ data, meta });
