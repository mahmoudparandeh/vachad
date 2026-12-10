import { TestBed } from '@angular/core/testing';
import { Session } from './session';
import {
  buildAuthentication,
  buildEnvelope,
  buildMe,
  buildRole,
  buildSelection,
} from '../testing/factories';
import { SESSION_STORAGE_KEY } from './session-storage';
import { AuthApi } from './auth-api';
import { Gateway } from '../api/gateway';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

describe('Persisted administrator session', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    localStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });
  it('saves token, user, roles and permissions together for the authenticated account', () => {
    const session = TestBed.inject(Session);
    session.establish(buildAuthentication());
    session.updateMe(buildMe());
    const saved = Object.values(localStorage).join('');
    expect(saved).toContain('synthetic-access');
    expect(saved).toContain('companies.read');
    expect(saved).toContain('super-admin');
    expect(saved).not.toContain('Synthetic-test-password');
    session.clear();
    expect(localStorage.length).toBe(0);
  });
  it('restores a round trip snapshot but grants access only after backend verification', () => {
    TestBed.inject(Session).establish(buildAuthentication());
    TestBed.inject(Session).updateMe(buildMe());
    TestBed.resetTestingModule();
    const restored = TestBed.inject(Session);
    expect(restored.restore()).toBe(true);
    expect(restored.accessToken()).toBe('synthetic-access');
    expect(restored.account()?.id).toBe(buildMe().id);
    expect(restored.authenticated()).toBe(false);
    expect(restored.can('companies.read')).toBe(false);
    restored.updateMe(buildMe());
    expect(restored.can('companies.read')).toBe(true);
    expect(restored.roles()[0]?.id).toBe(buildRole().id);
  });
  it('restores an unexpired role challenge without granting dashboard access', () => {
    TestBed.inject(Session).choose(buildSelection());
    TestBed.resetTestingModule();
    const restored = TestBed.inject(Session);
    expect(restored.restore()).toBe(false);
    expect(restored.selection()?.selectionToken).toBe(buildSelection().selectionToken);
    expect(restored.authenticated()).toBe(false);
    expect(restored.permissions()).toEqual([]);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });
  it('discards corrupt JSON without throwing or leaving storage behind', () => {
    localStorage.setItem(SESSION_STORAGE_KEY, '{broken');
    expect(TestBed.inject(Session).restore()).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });
  it('rejects a snapshot whose role and permission fields have invalid shapes', () => {
    TestBed.inject(Session).establish(buildAuthentication());
    const snapshot = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY)!);
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ ...snapshot, permissions: [42], roles: ['admin'] }),
    );
    TestBed.resetTestingModule();
    expect(TestBed.inject(Session).restore()).toBe(false);
    expect(localStorage.length).toBe(0);
  });
  it('removes expired auth rather than extending expiresIn during restoration', () => {
    TestBed.inject(Session).establish(buildAuthentication());
    const snapshot = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY)!);
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ ...snapshot, expiresAt: Date.now() - 1 }),
    );
    TestBed.resetTestingModule();
    expect(TestBed.inject(Session).restore()).toBe(false);
    expect(localStorage.length).toBe(0);
  });
  it('honors JWT expiry even when the stored expiry field was extended', () => {
    TestBed.inject(Session).establish(buildAuthentication());
    const snapshot = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY)!);
    const expired =
      'header.' + btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) - 1 })) + '.signature';
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        ...snapshot,
        tokens: { ...snapshot.tokens, accessToken: expired, refreshToken: expired },
        expiresAt: Date.now() + 100000,
      }),
    );
    TestBed.resetTestingModule();
    expect(TestBed.inject(Session).restore()).toBe(false);
    expect(localStorage.length).toBe(0);
  });
  it('expires an active session and removes its persisted roles and grants', () => {
    vi.useFakeTimers();
    const session = TestBed.inject(Session);
    session.establish(buildAuthentication({ expiresIn: 1 }));
    vi.advanceTimersByTime(1001);
    expect(session.authenticated()).toBe(false);
    expect(session.permissions()).toEqual([]);
    expect(localStorage.length).toBe(0);
  });
  it('replaces snapshots across account and role switches, and clears on role selection', () => {
    const session = TestBed.inject(Session);
    session.establish(buildAuthentication());
    const replacement = buildAuthentication({
      activeRole: buildRole({ slug: 'limited', id: '01900000-0000-4000-8000-000000000009' }),
      permissions: ['files.upload'],
      user: { ...buildAuthentication().user, id: '01900000-0000-4000-8000-000000000010' },
    });
    session.establish(replacement);
    const snapshot = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY)!);
    expect(snapshot.user.id).toBe(replacement.user.id);
    expect(snapshot.permissions).toEqual(['files.upload']);
    expect(snapshot.roles).toEqual([replacement.activeRole]);
    session.choose(buildSelection());
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(session.permissions()).toEqual([]);
  });
  it('verifies startup with the actual admin me operation and replaces stale local permissions', async () => {
    TestBed.inject(Session).establish(buildAuthentication({ permissions: ['users.delete'] }));
    TestBed.resetTestingModule();
    const call = vi.fn().mockResolvedValue(buildEnvelope(buildMe()));
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: Gateway, useValue: { call } }],
    });
    await TestBed.inject(AuthApi).restore();
    expect(call).toHaveBeenCalledWith('getApiV1AdminAuthMe', {});
    expect(TestBed.inject(Session).can('users.delete')).toBe(false);
    expect(TestBed.inject(Session).can('companies.read')).toBe(true);
  });
  it('removes rejected or revoked sessions on startup', async () => {
    TestBed.inject(Session).establish(buildAuthentication());
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: Gateway, useValue: { call: vi.fn().mockRejectedValue(new Error('REVOKED')) } },
      ],
    });
    await TestBed.inject(AuthApi).restore();
    expect(TestBed.inject(Session).authenticated()).toBe(false);
    expect(localStorage.length).toBe(0);
  });
  it('cleans up a local session even when the logout endpoint fails', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: Gateway, useValue: { call: vi.fn().mockRejectedValue(new Error('OFFLINE')) } },
      ],
    });
    TestBed.inject(Session).establish(buildAuthentication());
    await expect(TestBed.inject(AuthApi).logout()).rejects.toThrow('OFFLINE');
    expect(localStorage.length).toBe(0);
    expect(TestBed.inject(Session).roles()).toEqual([]);
  });
  it('refreshes an expired access token on startup only while the stored refresh JWT remains valid', async () => {
    const refreshToken =
      'header.' +
      btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })) +
      '.signature';
    TestBed.inject(Session).establish(buildAuthentication({ refreshToken }));
    const snapshot = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY)!);
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ ...snapshot, expiresAt: Date.now() - 1 }),
    );
    TestBed.resetTestingModule();
    const call = vi.fn((operation: string) =>
      Promise.resolve(
        buildEnvelope(
          operation === 'postApiV1AdminAuthRefresh'
            ? buildAuthentication({ refreshToken, accessToken: 'fresh-access' })
            : buildMe(),
        ),
      ),
    );
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: Gateway, useValue: { call } }],
    });
    await TestBed.inject(AuthApi).restore();
    expect(call).toHaveBeenCalledWith('postApiV1AdminAuthRefresh', { body: { refreshToken } });
    expect(TestBed.inject(Session).accessToken()).toBe('fresh-access');
    expect(TestBed.inject(Session).can('companies.read')).toBe(true);
    expect(JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY)!).tokens.accessToken).toBe(
      'fresh-access',
    );
  });
  it('rejects a backend snapshot belonging to a different user and removes all local grants', () => {
    const session = TestBed.inject(Session);
    session.establish(buildAuthentication());
    expect(() => session.updateMe(buildMe({ id: '01900000-0000-4000-8000-000000000099' }))).toThrow(
      'نشست',
    );
    expect(session.account()).toBeNull();
    expect(session.permissions()).toEqual([]);
    expect(localStorage.length).toBe(0);
  });
});
