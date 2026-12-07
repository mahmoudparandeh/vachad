import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { NzMessageService } from 'ng-zorro-antd/message';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { buildAuthenticated, buildJwt, buildMe, buildRole, buildSelection, buildTokens } from '../auth/testing/auth.factory';
import { AuthService } from '../auth/auth.service';
import { SessionService } from '../service/session.service';
import { parseStoredSession, SESSION_STORAGE_KEY } from '../service/session-storage';
import { globalInterceptor } from './http.interceptors';

describe('admin HTTP boundaries', () => {
  let client: HttpClient;
  let backend: HttpTestingController;
  let session: SessionService;
  const base = environment.apiUrl;
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(withInterceptors([globalInterceptor])), provideHttpClientTesting(),
      { provide: Router, useValue: { navigateByUrl: vi.fn().mockResolvedValue(true) } },
      { provide: NzMessageService, useValue: { error: vi.fn(), warning: vi.fn() } },
    ] });
    client = TestBed.inject(HttpClient); backend = TestBed.inject(HttpTestingController); session = TestBed.inject(SessionService);
  });
  afterEach(() => { backend.verify(); session.reset(); });

  async function authenticate() {
    session.setData(buildSelection());
    const pending = session.selectRole(buildRole().id);
    const selection = backend.expectOne(`${base}/auth/select-role`);
    expect(selection.request.headers.has('Authorization')).toBe(false);
    selection.flush({ success: true, message: '', data: buildAuthenticated() });
    await Promise.resolve();
    const me = backend.expectOne(`${base}/auth/me`);
    expect(me.request.headers.get('Authorization')).toBe(`Bearer ${buildTokens().accessToken}`);
    me.flush({ success: true, message: '', data: buildMe() });
    await pending;
  }

  it('never sends a role-selection proof as Authorization', () => {
    session.setData(buildSelection());
    TestBed.inject(AuthService).identify('0012345679').subscribe();
    const request = backend.expectOne(`${base}/auth/identify`);
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({ success: true, message: '', data: { flow: 'CONTINUE', methods: ['PASSWORD', 'OTP'] } });
  });

  it('shares one refresh for concurrent 401s and retries each request once with the rotated token', async () => {
    await authenticate();
    const received: string[] = [];
    client.get<string>(`${base}/cities`).subscribe((value) => received.push(value));
    client.get<string>(`${base}/units`).subscribe((value) => received.push(value));
    backend.expectOne(`${base}/cities`).flush({}, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne(`${base}/units`).flush({}, { status: 401, statusText: 'Unauthorized' });
    const refresh = backend.expectOne(`${base}/auth/refresh`);
    const settled = firstValueFrom(session.refreshAccess());
    expect(refresh.request.headers.has('Authorization')).toBe(false);
    expect(refresh.request.body).toEqual({ refreshToken: buildTokens().refreshToken });
    const rotated = buildTokens({ accessToken: buildJwt({ nonce: 'rotated' }), refreshToken: buildJwt({ type: 'refresh', jti: '01900000-0000-4000-8000-000000000007', exp: Math.floor(Date.now() / 1000) + 86400 }) });
    refresh.flush({ success: true, message: '', data: rotated });
    await Promise.resolve();
    backend.expectOne(`${base}/auth/me`).flush({ success: true, message: '', data: buildMe() });
    await settled;
    const cities = backend.expectOne(`${base}/cities`);
    const units = backend.expectOne(`${base}/units`);
    expect(cities.request.headers.get('Authorization')).toBe(`Bearer ${rotated.accessToken}`);
    expect(units.request.headers.get('Authorization')).toBe(`Bearer ${rotated.accessToken}`);
    cities.flush('cities-result'); units.flush('units-result');
    expect(received).toEqual(['cities-result', 'units-result']);
    expect(parseStoredSession(localStorage.getItem(SESSION_STORAGE_KEY))?.credentials).toEqual(rotated);
  });

  it('does not attach admin tokens to website authentication or unrelated origins', async () => {
    await authenticate();
    client.get(`${base}/website/auth/me`).subscribe();
    client.get('https://example.test/public').subscribe();
    const website = backend.expectOne(`${base}/website/auth/me`);
    const external = backend.expectOne('https://example.test/public');
    expect(website.request.headers.has('Authorization')).toBe(false);
    expect(external.request.headers.has('Authorization')).toBe(false);
    website.flush({}); external.flush({});
  });

  it('cancels an old-context query and clears local access immediately on logout', async () => {
    await authenticate();
    client.get(`${base}/cities`).subscribe();
    const cities = backend.expectOne(`${base}/cities`);
    session.logout();
    expect(cities.cancelled).toBe(true);
    expect(session.isLoggedIn()).toBe(false);
    expect(session.hasPermission('personnel.read')).toBe(false);
    const logout = backend.expectOne(`${base}/auth/logout`);
    expect(logout.request.headers.get('Authorization')).toBe(`Bearer ${buildTokens().accessToken}`);
    logout.flush({ success: true, message: '', data: null });
  });

  it('clears disabled-role authority on a flat denial without attempting refresh', async () => {
    await authenticate();
    const error = vi.fn();
    client.get(`${base}/auth/available-roles`).subscribe({ error });
    backend.expectOne(`${base}/auth/available-roles`).flush({ success: false, code: 'ROLE_SELECTION_REQUIRED', message: 'raw internal detail', errors: [] }, { status: 401, statusText: 'Unauthorized' });
    backend.expectNone(`${base}/auth/refresh`);
    expect(session.getToken()).toBeNull();
    expect(session.hasPermission('personnel.read')).toBe(false);
    expect(error).toHaveBeenCalledWith(expect.objectContaining({ code: 'ROLE_SELECTION_REQUIRED' }));
  });
});
