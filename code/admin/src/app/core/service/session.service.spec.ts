import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { NzMessageService } from 'ng-zorro-antd/message';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { buildAuthenticated, buildMe, buildRole, buildSelection, buildTokens } from '../auth/testing/auth.factory';
import { environment } from '../../../environments/environment';
import { SessionService } from './session.service';
import { parseStoredSession, SESSION_STORAGE_KEY } from './session-storage';

describe('admin session role boundary', () => {
  let session: SessionService;
  let http: HttpTestingController;
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(), provideHttpClientTesting(),
      { provide: Router, useValue: { navigateByUrl: vi.fn().mockResolvedValue(true) } },
      { provide: NzMessageService, useValue: { warning: vi.fn(), success: vi.fn() } },
    ] });
    session = TestBed.inject(SessionService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => { http.verify(); session.reset(); localStorage.clear(); });

  it('keeps a single-role primary proof out of token storage and blocks authenticated state', () => {
    session.setData(buildSelection());
    expect(session.isLoggedIn()).toBe(false);
    expect(session.getToken()).toBeNull();
    expect(localStorage.length).toBe(0);
    expect(session.hasPermission('personnel.read')).toBe(false);
  });

  async function authenticate() {
    session.setData(buildSelection());
    const pending = session.selectRole(buildRole().id);
    http.expectOne(`${environment.apiUrl}/auth/select-role`).flush({ success: true, message: '', data: buildAuthenticated() });
    await Promise.resolve();
    http.expectOne(`${environment.apiUrl}/auth/me`).flush({ success: true, message: '', data: buildMe({ roles: [buildRole(), buildRole({ id: '01900000-0000-4000-8000-000000000005', slug: 'other-role', name: 'نقش دوم' })] }) });
    await pending;
  }

  it('loads authoritative me before entering the dashboard and uses only active-role permissions', async () => {
    await authenticate();
    expect(session.isLoggedIn()).toBe(true);
    expect(session.hasRole('test-role')).toBe(true);
    expect(session.hasRole('other-role')).toBe(false);
    expect(session.hasPermission('personnel.read')).toBe(true);
    expect(session.hasPermission('users.delete')).toBe(false);
    expect(JSON.parse(localStorage.getItem('vachad.admin.session.v1') ?? 'null')).toMatchObject({
      version: 1, credentials: buildTokens(), user: { id: buildMe().id, permissions: ['personnel.read'] },
    });
  });

  it('prevents duplicate role submission while the first request is running', async () => {
    session.setData(buildSelection());
    const pending = session.selectRole(buildRole().id);
    await session.selectRole(buildRole().id);
    const requests = http.match(`${environment.apiUrl}/auth/select-role`);
    expect(requests).toHaveLength(1);
    requests[0].flush({ success: true, message: '', data: buildAuthenticated() });
    await Promise.resolve();
    http.expectOne(`${environment.apiUrl}/auth/me`).flush({ success: true, message: '', data: buildMe() });
    await pending;
  });

  it('keeps the valid active context if a role switch is rejected', async () => {
    await authenticate();
    const pending = session.switchRole('01900000-0000-4000-8000-000000000005');
    const failure = expect(pending).rejects.toMatchObject({ status: 403 });
    http.expectOne(`${environment.apiUrl}/auth/switch-role`).flush({}, { status: 403, statusText: 'Forbidden' });
    await failure;
    expect(session.isLoggedIn()).toBe(true);
    expect(session.getToken()).toBe(buildTokens().accessToken);
    expect(session.hasPermission('personnel.read')).toBe(true);
  });

  it('replaces old permissions with only the switch response grants after me hydration', async () => {
    await authenticate();
    const role = buildRole({ id: '01900000-0000-4000-8000-000000000005', slug: 'other-role', name: 'نقش دوم' });
    const pending = session.switchRole(role.id);
    http.expectOne(`${environment.apiUrl}/auth/switch-role`).flush({ success: true, message: '', data: buildAuthenticated({ activeRole: role, permissions: ['cities.read'] }) });
    await Promise.resolve();
    expect(session.hasPermission('personnel.read')).toBe(false);
    http.expectOne(`${environment.apiUrl}/auth/me`).flush({ success: true, message: '', data: buildMe({ activeRole: role, roles: [role], permissions: ['users.delete'] }) });
    await pending;
    expect(session.getToken()).toBe(buildTokens({}, role).accessToken);
    expect(session.hasRole('test-role')).toBe(false);
    expect(session.hasPermission('personnel.read')).toBe(false);
    expect(session.hasPermission('cities.read')).toBe(true);
    expect(session.hasPermission('users.delete')).toBe(false);
    expect(parseStoredSession(localStorage.getItem(SESSION_STORAGE_KEY))?.user.permissions).toEqual(['cities.read']);
  });

  it('installs the select-role response permissions without unioning me grants', async () => {
    session.setData(buildSelection());
    const pending = session.selectRole(buildRole().id);
    http.expectOne(`${environment.apiUrl}/auth/select-role`).flush({ success: true, message: '', data: buildAuthenticated({ permissions: [] }) });
    await Promise.resolve();
    expect(session.isLoggedIn()).toBe(false);
    http.expectOne(`${environment.apiUrl}/auth/me`).flush({ success: true, message: '', data: buildMe() });
    await pending;
    expect(session.isLoggedIn()).toBe(true);
    expect(session.permissionsSignal()).toEqual([]);
    expect(session.hasPermission('personnel.read')).toBe(false);
    expect(parseStoredSession(localStorage.getItem(SESSION_STORAGE_KEY))?.user.permissions).toEqual([]);
  });

  it.each([[401, 'ROLE_SELECTION_REQUIRED'], [403, 'NO_USABLE_ROLES']] as const)('clears stale authority on switch denial %s %s', async (status, code) => {
    await authenticate();
    const pending = session.switchRole('01900000-0000-4000-8000-000000000005');
    const failure = expect(pending).rejects.toMatchObject({ code });
    http.expectOne(`${environment.apiUrl}/auth/switch-role`).flush({ success: false, code, message: 'raw internal detail', errors: [] }, { status, statusText: 'Denied' });
    await failure;
    expect(session.isLoggedIn()).toBe(false);
    expect(session.getToken()).toBeNull();
    expect(session.permissionsSignal()).toEqual([]);
  });

  it('returns to restricted selection on refresh recovery and purges the old role', async () => {
    await authenticate();
    const first = session.refreshAccess();
    const second = session.refreshAccess();
    expect(first).toBe(second);
    const result: Array<string | null> = [];
    first.subscribe((value) => result.push(value));
    second.subscribe((value) => result.push(value));
    const settled = firstValueFrom(first);
    http.expectOne(`${environment.apiUrl}/auth/refresh`).flush({ success: true, message: '', data: buildSelection() });
    await settled;
    expect(result).toEqual([null, null]);
    expect(session.isLoggedIn()).toBe(false);
    expect(session.getToken()).toBeNull();
    expect(session.hasPermission('personnel.read')).toBe(false);
    expect(session.selection()).toEqual(buildSelection());
  });

  it('immediately revokes stale authority and installs only the refreshed active-role grants', async () => {
    await authenticate();
    const cancelled = vi.fn(); const changed = vi.fn();
    session.requestsCancelled$.subscribe(cancelled); session.contextChanged$.subscribe(changed);
    const pending = session.refreshAuthority();
    expect(session.hasPermission('personnel.read')).toBe(false);
    expect(cancelled).toHaveBeenCalledOnce(); expect(changed).toHaveBeenCalledOnce();
    http.expectOne(`${environment.apiUrl}/auth/me`).flush({ success: true, message: '', data: buildMe({ permissions: ['cities.read'] }) });
    await pending;
    expect(session.hasPermission('cities.read')).toBe(true);
    expect(session.hasPermission('personnel.read')).toBe(false);
    expect(parseStoredSession(localStorage.getItem(SESSION_STORAGE_KEY))?.user.permissions).toEqual(['cities.read']);
  });

  it('expires the session when refreshed authority cannot be verified', async () => {
    await authenticate();
    const pending = session.refreshAuthority();
    http.expectOne(`${environment.apiUrl}/auth/me`).flush({}, { status: 503, statusText: 'Unavailable' });
    await pending;
    expect(session.isLoggedIn()).toBe(false); expect(session.getToken()).toBeNull();
    expect(session.hasPermission('personnel.read')).toBe(false);
  });
});
