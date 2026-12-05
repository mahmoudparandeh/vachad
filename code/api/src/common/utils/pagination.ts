export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export interface PaginationInput {
  page?: number;
  limit?: number;
}

export interface NormalizedPagination {
  page: number;
  limit: number;
  skip: number;
  take: number;
}

/**
 * Clamps user-supplied pagination to safe bounds. Kept independent of Nest so
 * it can be unit tested and reused by any service.
 */
export function normalizePagination(input: PaginationInput = {}): NormalizedPagination {
  const page = Math.max(Math.trunc(input.page ?? DEFAULT_PAGE), 1);
  const requestedLimit = Math.trunc(input.limit ?? DEFAULT_PAGE_SIZE);
  const limit = Math.min(Math.max(requestedLimit, 1), MAX_PAGE_SIZE);

  return { page, limit, skip: (page - 1) * limit, take: limit };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function buildPaginationMeta(
  total: number,
  pagination: Pick<NormalizedPagination, 'page' | 'limit'>,
): PaginationMeta {
  return {
    page: pagination.page,
    limit: pagination.limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / pagination.limit),
  };
}
