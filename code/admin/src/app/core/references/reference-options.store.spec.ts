import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionService } from '../service/session.service';
import { buildReference } from '../testing/reference.factory';
import { CityOptionsStore, FieldOptionsStore, PositionOptionsStore, UnitOptionsStore } from './reference-options.store';
import { ReferenceService } from './reference.service';

describe('shared reference lookups', () => {
  const service = { all: vi.fn<ReferenceService['all']>(), get: vi.fn<ReferenceService['get']>() };
  let changed: Subject<void>;
  let cancelled: Subject<void>;
  beforeEach(() => {
    changed = new Subject<void>(); cancelled = new Subject<void>();
    service.all.mockReset().mockReturnValue(of([buildReference()]));
    service.get.mockReset().mockReturnValue(of(buildReference()));
    TestBed.configureTestingModule({ providers: [
      { provide: ReferenceService, useValue: service },
      { provide: SessionService, useValue: { contextChanged$: changed, requestsCancelled$: cancelled } },
    ] });
  });

  it.each([
    ['cities', CityOptionsStore], ['units', UnitOptionsStore],
    ['positions', PositionOptionsStore], ['fields', FieldOptionsStore],
  ] as const)('loads all %s without page parameters and resolves an out-of-list selected UUID', (kind, Store) => {
    const store = TestBed.inject(Store);
    store.loadAll({ storeId: 'form', params: { page: 1, limit: 100 } });
    store.loadDetail({ storeId: 'selected', id: buildReference().id });
    expect(service.all).toHaveBeenCalledExactlyOnceWith(kind);
    expect(service.get).toHaveBeenCalledExactlyOnceWith(kind, buildReference().id);
    expect(store.selectListData('form')()).toEqual([buildReference()]);
    expect(store.selectDetailData('selected')()).toEqual(buildReference());
    cancelled.next(); changed.next();
    expect(store.selectList('form')()).toBeNull();
    expect(store.selectDetail('selected')()).toBeNull();
  });
  it('rejects a numeric legacy selection before it reaches the API', () => {
    const store = TestBed.inject(CityOptionsStore);
    store.loadDetail({ storeId: 'selected', id: 1 });
    expect(service.get).not.toHaveBeenCalled();
    expect(store.selectDetailError('selected')()).toBeTruthy();
    expect(store.isDetailLoading('selected')()).toBe(false);
  });
});
