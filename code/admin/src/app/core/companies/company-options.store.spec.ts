import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { SessionService } from '../service/session.service';
import { buildCompany } from '../testing/business.factory';
import { CompaniesApiService } from './companies-api.service';
import { CompanyOptionsStore } from './company-options.store';

describe('shared company lookup', () => {
  it('keeps the four server groups and resolves a selected company outside them', () => {
    const company = buildCompany();
    const groups = { 1: [company], 2: [], 3: [], 4: [] };
    const typeBased = vi.fn(() => of(groups)); const get = vi.fn(() => of(company));
    TestBed.configureTestingModule({ providers: [
      { provide: CompaniesApiService, useValue: { typeBased, get } },
      { provide: SessionService, useValue: { contextChanged$: new Subject<void>(), requestsCancelled$: new Subject<void>() } },
    ] });
    const store = TestBed.inject(CompanyOptionsStore);
    store.loadList({ storeId: 'form', params: { page: 1, limit: 100 } });
    store.loadDetail({ storeId: 'selected', id: company.id });
    expect(typeBased).toHaveBeenCalledExactlyOnceWith();
    expect(store.selectListData('form')()).toEqual(groups);
    expect(get).toHaveBeenCalledWith(company.id);
    expect(store.selectDetailData('selected')()).toEqual(company);
    store.loadDetail({ storeId: 'invalid', id: 1 });
    expect(get).toHaveBeenCalledOnce(); expect(store.selectDetailError('invalid')()).toBeTruthy();
  });
});
