import {
  buildPaginationMeta,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  normalizePagination,
} from './pagination';

describe('pagination utils', () => {
  describe('normalizePagination', () => {
    it('falls back to the defaults when nothing is provided', () => {
      expect(normalizePagination()).toEqual({
        page: DEFAULT_PAGE,
        limit: DEFAULT_PAGE_SIZE,
        skip: 0,
        take: DEFAULT_PAGE_SIZE,
      });
    });

    it('computes skip from the requested page and limit', () => {
      expect(normalizePagination({ page: 3, limit: 10 })).toEqual({
        page: 3,
        limit: 10,
        skip: 20,
        take: 10,
      });
    });

    it('clamps page to at least 1 and limit to the allowed window', () => {
      expect(normalizePagination({ page: 0, limit: 0 }).page).toBe(1);
      expect(normalizePagination({ page: -5, limit: -5 }).limit).toBe(1);
      expect(normalizePagination({ page: 1, limit: MAX_PAGE_SIZE + 100 }).limit).toBe(
        MAX_PAGE_SIZE,
      );
    });

    it('truncates non-integer input', () => {
      expect(normalizePagination({ page: 2.9, limit: 5.9 })).toMatchObject({
        page: 2,
        limit: 5,
      });
    });
  });

  describe('buildPaginationMeta', () => {
    it('reports zero total pages for an empty result', () => {
      expect(buildPaginationMeta(0, { page: 1, limit: 20 })).toEqual({
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
      });
    });

    it('rounds the total page count up', () => {
      expect(buildPaginationMeta(41, { page: 2, limit: 20 })).toEqual({
        page: 2,
        limit: 20,
        total: 41,
        totalPages: 3,
      });
    });
  });
});
