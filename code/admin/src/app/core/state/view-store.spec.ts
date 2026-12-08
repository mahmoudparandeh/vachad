import { TestBed } from '@angular/core/testing';
import { Observable, of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/api-error';
import type { ReferenceResponseDto } from '../api/generated-contracts';
import type { BaseSearchRequest } from '../model/base';
import { SessionService } from '../service/session.service';
import { buildReference } from '../testing/reference.factory';
import { buildViewMeta, buildViewPage, buildViewQuery } from '../testing/view-store.factory';
import { viewStore } from './view-store';

describe('shared view store lifecycle', () => {
  type Page = ReturnType<typeof buildViewPage>;
  let list: ReturnType<typeof vi.fn<(query: BaseSearchRequest) => Observable<Page>>>;
  let all: ReturnType<typeof vi.fn<(query: BaseSearchRequest) => Observable<ReferenceResponseDto[]>>>;
  let get: ReturnType<typeof vi.fn<(id: string | number) => Observable<ReferenceResponseDto>>>;
  let cancelled: Subject<void>;
  let changed: Subject<void>;
  const Store = viewStore<ReferenceResponseDto, BaseSearchRequest>(() => ({ list, all, get }), () => [], {
    unfiltered: query => !query.search,
    upsert: (rows, item) => [...rows.filter(row => row.id !== item.id), item],
    remove: (rows, id) => rows.filter(row => row.id !== id),
  });
  let store: InstanceType<typeof Store>;

  beforeEach(() => {
    list = vi.fn(() => of(buildViewPage()));
    all = vi.fn(() => of([buildReference()]));
    get = vi.fn(() => of(buildReference()));
    cancelled = new Subject<void>(); changed = new Subject<void>();
    TestBed.configureTestingModule({ providers: [Store, { provide: SessionService, useValue: { requestsCancelled$: cancelled, contextChanged$: changed } }] });
    store = TestBed.inject(Store);
  });

  it('exposes pending, success, and pagination with the original filter and sort query', () => {
    const response = new Subject<Page>(); list.mockReturnValue(response);
    const query = buildViewQuery({ page: 2, search: 'sample', sortBy: 'name', order: 'acs' });
    store.loadList({ storeId: 'table', params: query });
    expect(store.isListLoading('table')()).toBe(true);
    expect(store.selectListError('table')()).toBeNull();
    expect(list).toHaveBeenCalledWith(query);
    response.next(buildViewPage([], buildViewMeta({ currentPage: 2, total: 0 }))); response.complete();
    expect(store.selectList('table')()).toMatchObject({ data: [], params: query, loading: false, error: null, meta: { currentPage: 2, total: 0 } });
  });
  it('keeps missing-list values stable across template selector calls and unrelated loads', () => {
    const initial = store.selectListData('unopened')();
    store.loadList({ storeId: 'table', params: buildViewQuery() });
    expect(store.selectListData('unopened')()).toBe(initial);
  });

  it('cancels only the replaced query and ignores its late result', () => {
    const first = new Subject<Page>(); const second = new Subject<Page>(); const other = new Subject<Page>();
    list.mockReturnValueOnce(first).mockReturnValueOnce(other).mockReturnValueOnce(second);
    store.loadList({ storeId: 'table', params: buildViewQuery() });
    store.loadList({ storeId: 'lookup', params: buildViewQuery() });
    store.loadList({ storeId: 'table', params: buildViewQuery({ search: 'latest' }) });
    first.next(buildViewPage()); first.complete();
    expect(store.isListLoading('table')()).toBe(true);
    expect(store.isListLoading('lookup')()).toBe(true);
    second.next(buildViewPage([])); second.complete();
    other.next(buildViewPage()); other.complete();
    expect(store.selectListData('table')()).toEqual([]);
    expect(store.selectListData('lookup')()).toEqual([buildReference()]);
  });

  it('clears failed data and pagination and permits a successful retry', () => {
    store.loadList({ storeId: 'table', params: buildViewQuery() });
    const response = new Subject<Page>(); list.mockReturnValueOnce(response);
    store.loadList({ storeId: 'table', params: buildViewQuery({ page: 2 }) });
    response.error(new ApiError('خطای آزمایشی', 503, 'TEST'));
    expect(store.selectList('table')()).toMatchObject({ data: null, loading: false, error: 'خطای آزمایشی', meta: undefined });
    store.loadList({ storeId: 'table', params: buildViewQuery() });
    expect(store.selectListError('table')()).toBeNull();
    expect(store.selectListData('table')()).toEqual([buildReference()]);
  });

  it('loads an unpaginated lookup through all and leaves table pagination untouched', () => {
    store.loadList({ storeId: 'table', params: buildViewQuery() });
    store.loadAll({ storeId: 'lookup', params: buildViewQuery({ page: -1 }) });
    expect(all).toHaveBeenCalledOnce(); expect(list).toHaveBeenCalledOnce();
    expect(store.selectListMeta('lookup')()).toBeUndefined();
    expect(store.selectListMeta('table')()).toEqual(buildViewMeta());
  });

  it('uses dedicated detail loading and clears a cancelled detail without affecting the table', () => {
    const detail = new Subject<ReferenceResponseDto>(); get.mockReturnValue(detail);
    store.loadList({ storeId: 'table', params: buildViewQuery() });
    store.loadDetail({ storeId: 'drawer', id: buildReference().id });
    expect(get).toHaveBeenCalledWith(buildReference().id);
    expect(store.isDetailLoading('drawer')()).toBe(true);
    store.clearDetail('drawer'); detail.next(buildReference()); detail.complete();
    expect(store.selectDetail('drawer')()).toBeNull();
    expect(store.selectListData('table')()).toEqual([buildReference()]);
  });

  it('resets detail errors on a replacement request and accepts its dedicated response', () => {
    const failed = new Subject<ReferenceResponseDto>(); get.mockReturnValueOnce(failed);
    store.loadDetail({ storeId: 'drawer', id: buildReference().id });
    failed.error(new ApiError('خطای آزمایشی', 404, 'TEST'));
    expect(store.selectDetailError('drawer')()).toBe('خطای آزمایشی');
    store.loadDetail({ storeId: 'drawer', id: buildReference().id });
    expect(store.selectDetail('drawer')()).toMatchObject({ data: buildReference(), loading: false, error: null });
  });

  it('clears lists and catalogs without allowing a late response to repopulate them', () => {
    store.loadList({ storeId: 'table', params: buildViewQuery() });
    const response = new Subject<Page>(); list.mockReturnValueOnce(response);
    store.loadList({ storeId: 'table', params: buildViewQuery() }); store.clearList('table');
    response.next(buildViewPage()); response.complete();
    expect(store.selectList('table')()).toBeNull(); expect(store.selectCatalogData('table')()).toBeNull();
  });

  it('keeps the unfiltered catalog while a filtered table changes and supports saved items', () => {
    store.loadList({ storeId: 'table', params: buildViewQuery() });
    list.mockReturnValueOnce(of(buildViewPage([])));
    store.loadList({ storeId: 'table', params: buildViewQuery({ search: 'missing' }) });
    expect(store.selectCatalogData('table')()).toEqual([buildReference()]);
    const updated = buildReference({ name: 'updated' }); store.upsertCatalogItem('table', updated);
    expect(store.selectCatalogData('table')()).toEqual([updated]);
    store.removeCatalogItem('table', updated.id); expect(store.selectCatalogData('table')()).toEqual([]);
  });

  it('cancels requests on a session event and resets every snapshot on context change', () => {
    const response = new Subject<Page>(); list.mockReturnValueOnce(response);
    store.loadList({ storeId: 'table', params: buildViewQuery() });
    store.loadDetail({ storeId: 'drawer', id: buildReference().id });
    cancelled.next(); changed.next(); response.next(buildViewPage()); response.complete();
    expect(store.selectList('table')()).toBeNull(); expect(store.selectDetail('drawer')()).toBeNull();
    expect(store.selectCatalogData('table')()).toBeNull();
    store.loadList({ storeId: 'table', params: buildViewQuery() });
    expect(store.selectListData('table')()).toEqual([buildReference()]);
  });

  it('releases a pending service subscription when its injector is destroyed', () => {
    const release = vi.fn(); list.mockReturnValue(new Observable(() => release));
    store.loadList({ storeId: 'table', params: buildViewQuery() }); TestBed.resetTestingModule();
    expect(release).toHaveBeenCalledOnce();
  });
  it('recovers from synchronous service validation errors and permits retry', () => {
    list.mockImplementationOnce(() => { throw new ApiError('خطای آزمایشی', 400, 'TEST'); });
    store.loadList({ storeId: 'table', params: buildViewQuery() });
    expect(store.selectListError('table')()).toBe('خطای آزمایشی');
    expect(store.isListLoading('table')()).toBe(false);
    store.loadList({ storeId: 'table', params: buildViewQuery() });
    expect(store.selectListData('table')()).toEqual([buildReference()]);
  });
  it('recovers from synchronous unpaginated lookup validation and permits retry', () => {
    all.mockImplementationOnce(() => { throw new ApiError('خطای آزمایشی', 400, 'TEST'); });
    store.loadAll({ storeId: 'lookup', params: buildViewQuery({ page: -1 }) });
    expect(store.selectList('lookup')()).toMatchObject({ data: null, loading: false, error: 'خطای آزمایشی' });
    store.loadAll({ storeId: 'lookup', params: buildViewQuery({ page: -1 }) });
    expect(store.selectList('lookup')()).toMatchObject({ data: [buildReference()], loading: false, error: null });
  });
  it('recovers from synchronous detail validation without terminating future loads', () => {
    get.mockImplementationOnce(() => { throw new ApiError('خطای آزمایشی', 400, 'TEST'); });
    store.loadDetail({ storeId: 'drawer', id: buildReference().id });
    expect(store.selectDetail('drawer')()).toMatchObject({ data: null, loading: false, error: 'خطای آزمایشی' });
    store.loadDetail({ storeId: 'drawer', id: buildReference().id });
    expect(store.selectDetail('drawer')()).toMatchObject({ data: buildReference(), loading: false, error: null });
  });
});
