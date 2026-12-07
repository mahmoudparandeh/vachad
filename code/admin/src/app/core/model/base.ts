import { PaginationMeta } from './pagination';

export interface BaseDto {
  id: number;
  createdAt: string;
  updatedAt: string | null;
}

export interface BaseSearchRequest {
  search?: string;
  order?: 'acs' | 'desc';
  sortBy?: string;
  limit: number;
  page: number;
}

export interface ResourceState<T, P = undefined> {
  data: T | null;
  loading: boolean;
  error: string | null;
  params?: P;
  meta?: PaginationMeta;
}
