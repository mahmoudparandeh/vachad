import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router } from '@angular/router';
import { NzMessageService } from 'ng-zorro-antd/message';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { buildAuthenticated, buildExpiredRefreshSession, buildExpiredSession, buildJwt, buildMe, buildRole, buildSelection, buildStoredSession, buildTokens } from '../auth/testing/auth.factory';
import { HasPermissionDirective } from '../directive/has-permission';
import { authGuard } from '../guard/auth.guard';
import { hasLoggedInGuard } from '../guard/has-logged-in.guard';
import { globalInterceptor } from '../interceptor/http.interceptors';
import { isNavVisible, sidebarMenuItems } from '../../layout/nav-item';
import { parseStoredSession, SESSION_STORAGE_KEY } from './session-storage';
import { SessionService } from './session.service';

@Component({ imports: [HasPermissionDirective], template: '<button *appHasPermission="\'personnel.read\'">Personnel</button><button *appHasPermission="\'cities.read\'">Cities</button>' })
class PermissionHost {}

describe('persistent admin session', () => {
  const base = environment.apiUrl;
  let session: SessionService;
  let http: HttpTestingController;
  let client: HttpClient;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [
      provideRouter([]), provideHttpClient(withInterceptors([globalInterceptor])), provideHttpClientTesting(),
      { provide: NzMessageService, useValue: { error: vi.fn(), warning: vi.fn() } },
    ] });
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  });

  afterEach(() => {
    http.verify();
    session?.reset();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  function restore(raw = JSON.stringify(buildStoredSession())): SessionService {
    localStorage.setItem(SESSION_STORAGE_KEY, raw);
    session = TestBed.inject(SessionService);
    return session;
  }

  function guard(permissions: string[] = ['personnel.read']) {
    const route = new ActivatedRouteSnapshot();
    route.data = { permissions };
    return TestBed.runInInjectionContext(() => authGuard(route, router.routerState.snapshot));
  }

  function me(identity = buildMe()) {
    const request = http.expectOne(`${base}/auth/me`);
    expect(request.request.headers.get('Authorization')).toBe(`Bearer ${session.getToken()}`);
    request.flush({ success: true, message: '', data: identity });
  }

  async function validate() {
    restore();
    const ready = session.initialize();
    me();
    await ready;
  }

  function storageEvent(key: string | null = SESSION_STORAGE_KEY) {
    window.dispatchEvent(new StorageEvent('storage', { key, storageArea: localStorage }));
  }

  it('waits for one authoritative me before guards and protected API calls use a restored session', async () => {
    restore();
    const first = session.initialize();
    expect(session.initialize()).toBe(first);
    const access = guard();
    const received = vi.fn();
    client.get(`${base}/cities`).subscribe(received);
    http.expectNone(`${base}/cities`);
    expect(session.isLoggedIn()).toBe(false);
    expect(session.permissionsSignal()).toEqual([]);
    expect(session.check({ permissions: ['personnel.read'] })).toBe(false);
    me();
    await first;
    expect(await access).toBe(true);
    const request = http.expectOne(`${base}/cities`);
    expect(request.request.headers.get('Authorization')).toBe(`Bearer ${buildTokens().accessToken}`);
    request.flush([]);
    expect(received).toHaveBeenCalledOnce();
    expect(session.getUser()).toEqual(buildMe());
    expect(session.hasRole(buildRole().slug)).toBe(true);
    expect(session.hasPermission('personnel.read')).toBe(true);
  });

  it('updates directive and navigation permissions from me instead of granting cached permissions', async () => {
    restore();
    const fixture = TestBed.createComponent(PermissionHost);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toBe('');
    const ready = session.initialize();
    me(buildMe({ permissions: ['cities.read'] }));
    await ready;
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toBe('Cities');
    const visible = sidebarMenuItems.filter((item) => isNavVisible(item, (permission) => session.hasPermission(permission)));
    expect(visible.map((item) => item.route)).toEqual(['/', '/configuration']);
    expect(session.check({ permissions: ['cities.read', 'personnel.read'], match: 'all' })).toBe(false);
    expect(session.hasPermission('cities.read')).toBe(true);
    expect(parseStoredSession(localStorage.getItem(SESSION_STORAGE_KEY))?.user.permissions).toEqual(['cities.read']);
  });

  it('redirects a restored session away from login only after validation', async () => {
    restore();
    const pending = TestBed.runInInjectionContext(() => hasLoggedInGuard(new ActivatedRouteSnapshot(), router.routerState.snapshot));
    me();
    expect(router.serializeUrl(await pending as ReturnType<Router['createUrlTree']>)).toBe('/');
  });

  it('denies a cached route grant removed by the server', async () => {
    restore();
    const pending = guard();
    me(buildMe({ permissions: [] }));
    expect(router.serializeUrl(await pending as ReturnType<Router['createUrlTree']>)).toBe('/');
    expect(session.hasPermission('personnel.read')).toBe(false);
  });

  it.each(['{', 'null', JSON.stringify(buildSelection()), JSON.stringify(buildTokens()), JSON.stringify({ ...buildStoredSession(), version: 2 }), JSON.stringify({ ...buildStoredSession(), accessExpiresAt: 1 })])('discards invalid cached state without issuing API calls: case %#', async (raw) => {
    restore(raw);
    await session.initialize();
    expect(session.getToken()).toBeNull();
    expect(session.getUser()).toBeNull();
    expect(session.permissionsSignal()).toEqual([]);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    http.expectNone(`${base}/auth/me`);
    http.expectNone(`${base}/auth/refresh`);
    expect(router.serializeUrl(await guard() as ReturnType<Router['createUrlTree']>)).toBe('/auth/login');
  });

  it.each([
    buildStoredSession({ credentials: buildTokens({ accessToken: 'not-a-jwt' }) }),
    buildStoredSession({ credentials: buildTokens({ accessToken: buildJwt({ type: 'selection' }) }) }),
    buildStoredSession({ credentials: buildTokens({ refreshToken: buildJwt({ type: 'access' }) }) }),
    buildStoredSession({ credentials: buildTokens({ refreshToken: buildJwt({ type: 'refresh', roleContext: 1 }) }) }),
    buildStoredSession({ user: buildMe({ activeRole: buildRole({ id: '01900000-0000-4000-8000-000000000099' }) }) }),
    buildStoredSession({ user: buildMe({ roles: [] }) }),
    buildStoredSession({ user: buildMe({ permissions: ['personnel.read', 'personnel.read'] }) }),
    buildStoredSession({ user: buildMe({ sessionId: '01900000-0000-4000-8000-000000000099' }) }),
    buildStoredSession({ refreshExpiresAt: 1 }),
    buildExpiredRefreshSession(),
  ])('rejects malformed tokens and inconsistent identity, role, permission or expiry context: case %#', async (snapshot) => {
    restore(JSON.stringify(snapshot));
    await session.initialize();
    expect(session.isLoggedIn()).toBe(false);
    expect(session.getToken()).toBeNull();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    http.expectNone(`${base}/auth/me`);
    http.expectNone(`${base}/auth/refresh`);
  });

  it('refreshes expired restored access once before validating me and unlocking guards', async () => {
    restore(JSON.stringify(buildExpiredSession()));
    const ready = session.initialize();
    const allowed = guard();
    const refresh = http.expectOne(`${base}/auth/refresh`);
    expect(refresh.request.headers.has('Authorization')).toBe(false);
    expect(refresh.request.body).toEqual({ refreshToken: buildTokens().refreshToken });
    expect(session.hasPermission('personnel.read')).toBe(false);
    refresh.flush({ success: true, message: '', data: buildTokens() });
    await Promise.resolve();
    me();
    await ready;
    expect(await allowed).toBe(true);
    expect(parseStoredSession(localStorage.getItem(SESSION_STORAGE_KEY))?.credentials).toEqual(buildTokens());
  });

  it('uses a single bounded refresh if me rejects a structurally valid cached access token', async () => {
    restore();
    const ready = session.initialize();
    http.expectOne(`${base}/auth/me`).flush({}, { status: 401, statusText: 'Unauthorized' });
    await Promise.resolve();
    http.expectOne(`${base}/auth/refresh`).flush({ success: true, message: '', data: buildTokens() });
    await Promise.resolve();
    http.expectOne(`${base}/auth/me`).flush({}, { status: 401, statusText: 'Unauthorized' });
    await ready;
    expect(session.isLoggedIn()).toBe(false);
    expect(session.getToken()).toBeNull();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    http.expectNone(`${base}/auth/refresh`);
  });

  it('shares a running refresh with new API calls without a second me using the old token', async () => {
    await validate();
    const refreshResult = firstValueFrom(session.refreshAccess());
    const received = vi.fn();
    client.get(`${base}/cities`).subscribe(received);
    http.expectNone(`${base}/auth/me`);
    http.expectNone(`${base}/cities`);
    http.expectOne(`${base}/auth/refresh`).flush({ success: true, message: '', data: buildTokens() });
    await Promise.resolve();
    me();
    await refreshResult;
    await session.initialize();
    http.expectOne(`${base}/cities`).flush([]);
    expect(received).toHaveBeenCalledOnce();
  });

  it('finishes token rotation before replacing authority so it never persists the consumed refresh token', async () => {
    await validate();
    const rotated = buildTokens({ accessToken: buildJwt({ nonce: 'authority-rotation' }), refreshToken: buildJwt({ type: 'refresh', nonce: 'authority-rotation', exp: Math.floor(buildStoredSession().refreshExpiresAt / 1000) }) });
    const rotating = firstValueFrom(session.refreshAccess());
    const updating = session.refreshAuthority();
    const settled = session.initialize();
    http.expectOne(`${base}/auth/refresh`).flush({ success: true, message: '', data: rotated });
    await Promise.resolve();
    me();
    await rotating;
    await settled;
    me(buildMe({ permissions: ['cities.read'] }));
    await updating;
    const persisted = parseStoredSession(localStorage.getItem(SESSION_STORAGE_KEY));
    expect(persisted?.credentials).toEqual(rotated);
    expect(persisted?.user.permissions).toEqual(['cities.read']);
    expect(session.hasPermission('personnel.read')).toBe(false);
  });

  it('waits for a browser refresh lock and validates a peer-rotated session instead of reusing its refresh token', async () => {
    await validate();
    let grant!: () => void;
    const gate = new Promise<void>((resolve) => { grant = resolve; });
    const request = vi.fn((_name: string, _options: unknown, callback: () => Promise<string | null>) => gate.then(callback));
    vi.spyOn(window, 'navigator', 'get').mockReturnValue({ locks: { request } } as unknown as Navigator);
    const pending = firstValueFrom(session.refreshAccess());
    http.expectNone(`${base}/auth/refresh`);
    const rotated = buildTokens({ accessToken: buildJwt({ nonce: 'peer' }), refreshToken: buildJwt({ type: 'refresh', nonce: 'peer', exp: Math.floor(buildStoredSession().refreshExpiresAt / 1000) }) });
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(buildStoredSession({ credentials: rotated })));
    grant();
    await Promise.resolve();
    me();
    expect(await pending).toBe(rotated.accessToken);
    expect(request).toHaveBeenCalledWith(`${SESSION_STORAGE_KEY}.refresh`, { mode: 'exclusive' }, expect.any(Function));
    http.expectNone(`${base}/auth/refresh`);
    expect(session.isLoggedIn()).toBe(true);
  });

  it('holds the browser refresh lock until me and the replacement storage write finish', async () => {
    await validate();
    let released = false;
    const request = vi.fn((_name: string, _options: unknown, callback: () => Promise<string | null>) => callback().finally(() => { released = true; }));
    vi.spyOn(window, 'navigator', 'get').mockReturnValue({ locks: { request } } as unknown as Navigator);
    const pending = firstValueFrom(session.refreshAccess());
    const rotated = buildTokens({ accessToken: buildJwt({ nonce: 'locked-rotation' }) });
    http.expectOne(`${base}/auth/refresh`).flush({ success: true, message: '', data: rotated });
    await Promise.resolve();
    expect(released).toBe(false);
    me();
    await pending;
    expect(released).toBe(true);
    expect(parseStoredSession(localStorage.getItem(SESSION_STORAGE_KEY))?.credentials).toEqual(rotated);
    expect(request).toHaveBeenCalledOnce();
  });

  it('keeps bounded refresh usable if browser policy rejects lock acquisition', async () => {
    await validate();
    const request = vi.fn().mockRejectedValue(new Error('Browser policy'));
    vi.spyOn(window, 'navigator', 'get').mockReturnValue({ locks: { request } } as unknown as Navigator);
    const pending = firstValueFrom(session.refreshAccess());
    await Promise.resolve();
    http.expectOne(`${base}/auth/refresh`).flush({ success: true, message: '', data: buildTokens() });
    await Promise.resolve();
    me();
    expect(await pending).toBe(buildTokens().accessToken);
    expect(request).toHaveBeenCalledOnce();
    http.expectNone(`${base}/auth/refresh`);
  });

  it.each([[401, 'ROLE_SELECTION_REQUIRED'], [403, 'NO_USABLE_ROLES'], [403, 'ROLE_NOT_ASSIGNED'], [503, 'SERVICE_UNAVAILABLE']] as const)('clears restored grants on authoritative denial %s %s without retrying refresh', async (status, code) => {
    restore();
    const ready = session.initialize();
    http.expectOne(`${base}/auth/me`).flush({ success: false, code, message: '', errors: [] }, { status, statusText: 'Denied' });
    await ready;
    expect(session.isLoggedIn()).toBe(false);
    expect(session.getToken()).toBeNull();
    expect(session.getUser()).toBeNull();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    http.expectNone(`${base}/auth/refresh`);
  });

  it('clears all persisted and in-memory authority on rejected refresh', async () => {
    restore(JSON.stringify(buildExpiredSession()));
    const ready = session.initialize();
    http.expectOne(`${base}/auth/refresh`).flush({}, { status: 401, statusText: 'Unauthorized' });
    await ready;
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(session.getUser()).toBeNull();
  });

  it('does not restore a late me response after a logout reset', async () => {
    restore();
    const ready = session.initialize();
    const request = http.expectOne(`${base}/auth/me`);
    session.reset();
    request.flush({ success: true, message: '', data: buildMe() });
    await ready;
    expect(session.getUser()).toBeNull();
    expect(session.getToken()).toBeNull();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('clears old authenticated data when refresh requires explicit role selection and never stores its proof', async () => {
    restore(JSON.stringify(buildExpiredSession()));
    const ready = session.initialize();
    http.expectOne(`${base}/auth/refresh`).flush({ success: true, message: '', data: buildSelection() });
    await ready;
    expect(session.selection()).toEqual(buildSelection());
    expect(session.getToken()).toBeNull();
    expect(session.getUser()).toBeNull();
    expect(session.hasPermission('personnel.read')).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it.each(['logout', 'logoutAll'] as const)('clears storage immediately on %s even when revocation fails', async (action) => {
    await validate();
    session[action]();
    expect(session.getToken()).toBeNull();
    expect(session.getUser()).toBeNull();
    expect(session.hasPermission('personnel.read')).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    http.expectOne(`${base}/auth/${action === 'logout' ? 'logout' : 'logout-all'}`).flush({}, { status: 503, statusText: 'Unavailable' });
  });

  it('clears this tab on cross-tab logout and cancels outstanding protected requests', async () => {
    await validate();
    client.get(`${base}/cities`).subscribe();
    const request = http.expectOne(`${base}/cities`);
    localStorage.removeItem(SESSION_STORAGE_KEY);
    storageEvent();
    expect(request.cancelled).toBe(true);
    expect(session.getUser()).toBeNull();
    expect(session.getToken()).toBeNull();
    expect(session.check({ permissions: ['personnel.read'] })).toBe(false);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/auth/login');
  });

  it('revalidates a cross-tab role replacement, discards previous grants and does not echo identical snapshots', async () => {
    await validate();
    const role = buildRole({ id: '01900000-0000-4000-8000-000000000005', slug: 'other-role' });
    const identity = buildMe({ activeRole: role, roles: [role], permissions: ['cities.read'] });
    const snapshot = buildStoredSession({ credentials: buildTokens({}, role), user: identity });
    const raw = JSON.stringify(snapshot);
    localStorage.setItem(SESSION_STORAGE_KEY, raw);
    const writes = vi.spyOn(Storage.prototype, 'setItem');
    storageEvent();
    expect(session.hasPermission('personnel.read')).toBe(false);
    expect(session.hasPermission('cities.read')).toBe(false);
    me(identity);
    await session.initialize();
    expect(session.hasPermission('cities.read')).toBe(true);
    expect(session.hasPermission('personnel.read')).toBe(false);
    expect(session.hasRole('other-role')).toBe(true);
    expect(writes).not.toHaveBeenCalled();
    storageEvent();
    http.expectNone(`${base}/auth/me`);
  });

  it('revalidates peer token rotation in the same role without clearing stores or changing the current view', async () => {
    await validate();
    const cancelled = vi.fn();
    const changed = vi.fn();
    session.requestsCancelled$.subscribe(cancelled);
    session.contextChanged$.subscribe(changed);
    const rotated = buildTokens({ accessToken: buildJwt({ nonce: 'same-role' }) });
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(buildStoredSession({ credentials: rotated })));
    storageEvent();
    expect(session.hasPermission('personnel.read')).toBe(false);
    me();
    await session.initialize();
    expect(session.getToken()).toBe(rotated.accessToken);
    expect(session.hasPermission('personnel.read')).toBe(true);
    expect(cancelled).not.toHaveBeenCalled();
    expect(changed).not.toHaveBeenCalled();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('ignores unrelated storage events and responds to storage.clear', async () => {
    await validate();
    storageEvent('another-app');
    expect(session.isLoggedIn()).toBe(true);
    localStorage.clear();
    storageEvent(null);
    expect(session.isLoggedIn()).toBe(false);
  });
});

describe('session storage unavailable or server-side', () => {
  let session: SessionService;
  let http: HttpTestingController;
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(), provideHttpClientTesting(),
      { provide: Router, useValue: { navigateByUrl: vi.fn().mockResolvedValue(true) } },
      { provide: NzMessageService, useValue: { warning: vi.fn() } },
    ] });
  });
  afterEach(() => { http?.verify(); session?.reset(); vi.restoreAllMocks(); localStorage.clear(); });

  it('does not access browser storage on the server', async () => {
    TestBed.overrideProvider(PLATFORM_ID, { useValue: 'server' });
    const storage = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw new Error('Unavailable'); });
    session = TestBed.inject(SessionService);
    await session.initialize();
    expect(session.isLoggedIn()).toBe(false);
    expect(storage).not.toHaveBeenCalled();
  });

  it('stays anonymous when the browser denies access to localStorage', async () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw new Error('Unavailable'); });
    session = TestBed.inject(SessionService);
    await session.initialize();
    expect(session.getToken()).toBeNull();
  });

  it('handles read, write and removal exceptions while keeping successful memory authentication usable', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('Unavailable'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Quota exceeded'); });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('Unavailable'); });
    session = TestBed.inject(SessionService);
    http = TestBed.inject(HttpTestingController);
    session.setData(buildSelection());
    const ready = session.selectRole(buildRole().id);
    http.expectOne(`${environment.apiUrl}/auth/select-role`).flush({ success: true, message: '', data: buildAuthenticated() });
    await Promise.resolve();
    http.expectOne(`${environment.apiUrl}/auth/me`).flush({ success: true, message: '', data: buildMe() });
    await ready;
    expect(session.isLoggedIn()).toBe(true);
    expect(session.hasPermission('personnel.read')).toBe(true);
    session.reset();
    expect(session.getToken()).toBeNull();
  });
});
