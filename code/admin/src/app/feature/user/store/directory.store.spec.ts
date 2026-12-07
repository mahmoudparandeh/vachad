import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SessionService } from '../../../core/service/session.service';
import { buildPage, buildUser, fixtureIds } from '../../../core/testing/business.factory';
import { buildEnvelope } from '../../../core/testing/reference.factory';
import { UsersDirectoryStore } from './directory.store';

describe('Business directory request scope', () => {
  let cancelled: Subject<void>; let changed: Subject<void>; let http: HttpTestingController;
  beforeEach(() => {
    cancelled = new Subject(); changed = new Subject();
    TestBed.configureTestingModule({ providers: [UsersDirectoryStore, { provide: SessionService, useValue: { requestsCancelled$: cancelled, contextChanged$: changed } }] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('loads detail separately and discards a late older detail request', () => {
    const store = TestBed.inject(UsersDirectoryStore);
    store.loadDetail(fixtureIds.user);
    const old = http.expectOne(`${environment.apiUrl}/users/${fixtureIds.user}`);
    const current = buildUser({ id: fixtureIds.personnel });
    store.loadDetail(current.id);
    expect(old.cancelled).toBe(true); expect(store.detail()).toBeNull();
    http.expectOne(`${environment.apiUrl}/users/${current.id}`).flush(buildEnvelope(current));
    expect(store.detail()).toEqual(current); expect(store.detailLoading()).toBe(false);
  });
  it('cancels in-flight responses and clears all list/detail data at a role boundary', () => {
    const store = TestBed.inject(UsersDirectoryStore);
    store.loadList({ page: 1 });
    http.expectOne(req => req.url.endsWith('/users')).flush(buildEnvelope(buildPage([buildUser()])));
    store.loadDetail(fixtureIds.user);
    const detail = http.expectOne(`${environment.apiUrl}/users/${fixtureIds.user}`);
    cancelled.next(); changed.next();
    expect(detail.cancelled).toBe(true); expect(store.entities()).toEqual([]);
    expect(store.detail()).toBeNull(); expect(store.meta()).toBeNull(); expect(store.loading()).toBe(false);
  });
  it('keeps a detail error separate from list content and supports retry', () => {
    const store = TestBed.inject(UsersDirectoryStore); store.loadDetail(fixtureIds.user);
    http.expectOne(`${environment.apiUrl}/users/${fixtureIds.user}`).flush({}, { status: 404, statusText: 'Not Found' });
    expect(store.detail()).toBeNull(); expect(store.detailError()).not.toBe('');
    store.loadDetail(fixtureIds.user);
    http.expectOne(`${environment.apiUrl}/users/${fixtureIds.user}`).flush(buildEnvelope(buildUser()));
    expect(store.detail()).toEqual(buildUser()); expect(store.detailError()).toBe('');
  });
});
