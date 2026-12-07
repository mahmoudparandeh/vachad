import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SessionService } from '../../../core/service/session.service';
import { buildEnvelope, buildReference, buildReferencePage } from '../../../core/testing/reference.factory';
import { ReferenceStore } from './reference.store';

describe('ReferenceStore request and selected-role isolation', () => {
  let store: InstanceType<typeof ReferenceStore>;
  let http: HttpTestingController;
  let cancelled: Subject<void>;
  let changed: Subject<void>;
  beforeEach(() => {
    cancelled = new Subject<void>(); changed = new Subject<void>();
    TestBed.configureTestingModule({ providers: [ReferenceStore, provideHttpClient(), provideHttpClientTesting(), { provide: SessionService, useValue: { requestsCancelled$: cancelled, contextChanged$: changed } }] });
    store = TestBed.inject(ReferenceStore); http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('cancels an older detail when a different UUID is opened and never exposes the old record', () => {
    const first = buildReference(); const second = buildReference({ id: '01900000-0000-4000-8000-000000000102', name: 'جزئیات جدید' });
    store.loadDetail({ kind: 'cities', id: first.id });
    const oldRequest = http.expectOne(`${environment.apiUrl}/cities/${first.id}`);
    store.loadDetail({ kind: 'cities', id: second.id });
    expect(oldRequest.cancelled).toBe(true); expect(store.detail()).toBeNull(); expect(store.detailLoading()).toBe(true);
    http.expectOne(`${environment.apiUrl}/cities/${second.id}`).flush(buildEnvelope(second));
    expect(store.detail()).toEqual(second); expect(store.detailLoading()).toBe(false);
  });

  it('closing a drawer cancels its detail request and removes its contents', () => {
    const item = buildReference();
    store.loadDetail({ kind: 'fields', id: item.id });
    const request = http.expectOne(`${environment.apiUrl}/fields/${item.id}`);
    store.loadDetail(null);
    expect(request.cancelled).toBe(true); expect(store.detail()).toBeNull(); expect(store.detailLoading()).toBe(false);
  });

  it('clears loaded lists and cancels pending selector data when the selected role changes', () => {
    const page = buildReferencePage();
    store.loadList({ kind: 'units', query: { page: 1, limit: 20 } });
    http.expectOne((req) => req.url.endsWith('/units')).flush(buildEnvelope(page));
    expect(store.entities()).toEqual(page.items);
    store.loadParents('units');
    const request = http.expectOne(`${environment.apiUrl}/units/all`);
    cancelled.next(); changed.next();
    expect(request.cancelled).toBe(true); expect(store.entities()).toEqual([]); expect(store.parentEntities()).toEqual([]); expect(store.meta()).toBeNull();
  });

  it('keeps failed detail in an error state without reusing list data', () => {
    const page = buildReferencePage();
    store.loadList({ kind: 'positions', query: {} });
    http.expectOne(`${environment.apiUrl}/positions`).flush(buildEnvelope(page));
    store.loadDetail({ kind: 'positions', id: page.items[0].id });
    http.expectOne(`${environment.apiUrl}/positions/${page.items[0].id}`).flush({}, { status: 404, statusText: 'Not Found' });
    expect(store.detail()).toBeNull(); expect(store.detailError()).not.toBe(''); expect(store.detailLoading()).toBe(false);
    expect(store.entities()).toEqual(page.items);
  });
});
