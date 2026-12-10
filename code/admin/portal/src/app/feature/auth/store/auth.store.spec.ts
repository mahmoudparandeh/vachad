import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { AuthStore } from './auth.store';
import { AuthApi } from '../../../core/auth/auth-api';
import { Session } from '../../../core/auth/session';
import { buildChallenge, buildCredentials, buildEnvelope, buildOtpRequest, buildSelection } from '../../../core/testing/factories';
describe('Admin login flow', () => {
  beforeEach(() => { localStorage.clear(); });
  afterEach(() => { localStorage.clear(); vi.useRealTimers(); });
  it('does not accept a password change before OTP has produced a challenge', async () => {
    const setPassword = vi.fn();
    TestBed.configureTestingModule({
      providers: [AuthStore, provideRouter([]), { provide: AuthApi, useValue: { setPassword } }],
    });
    const store = TestBed.inject(AuthStore);
    store.run({ action: 'setPassword', credentials: buildCredentials() });
    await vi.waitFor(() => expect(store.busy()).toBe(false));
    expect(setPassword).not.toHaveBeenCalled();
    expect(store.error()).toContain('کد تأیید');
  });
  it('continues a successful password reset through real password login to role selection', async () => {
    const password = vi.fn().mockResolvedValue(buildEnvelope(buildSelection()));
    const setPassword = vi.fn().mockResolvedValue({ kind: 'reset' });
    TestBed.configureTestingModule({ providers: [
      AuthStore, provideRouter([{ path: 'auth/roles', children: [] }]),
      { provide: AuthApi, useValue: {
        request: vi.fn().mockResolvedValue(buildEnvelope(buildOtpRequest())),
        verify: vi.fn().mockResolvedValue(buildEnvelope(buildChallenge())),
        setPassword, password,
      } },
    ] });
    const store = TestBed.inject(AuthStore);
    store.setMode('forgot');
    store.run({ action: 'request', credentials: buildCredentials() });
    await vi.waitFor(() => expect(store.step()).toBe('verify'));
    store.run({ action: 'verify', credentials: buildCredentials() });
    await vi.waitFor(() => expect(store.step()).toBe('newPassword'));
    store.run({ action: 'setPassword', credentials: buildCredentials() });
    await vi.waitFor(() => expect(TestBed.inject(Session).selection()).not.toBeNull());
    expect(password).toHaveBeenCalledWith(buildCredentials().nationalCode, buildCredentials().password);
    expect(TestBed.inject(Session).authenticated()).toBe(false);
    expect(store.challenge()).toBe('');
  });
  it('keeps OTP login separate from first password setup when the backend returns a setup challenge', async () => {
    TestBed.configureTestingModule({ providers: [AuthStore, provideRouter([]), { provide: AuthApi, useValue: {
      request: vi.fn().mockResolvedValue(buildEnvelope(buildOtpRequest())),
      verify: vi.fn().mockResolvedValue(buildEnvelope(buildChallenge())),
    } }] });
    const store = TestBed.inject(AuthStore);
    store.setMode('otp');
    store.run({ action: 'request', credentials: buildCredentials() });
    await vi.waitFor(() => expect(store.step()).toBe('verify'));
    store.run({ action: 'verify', credentials: buildCredentials() });
    await vi.waitFor(() => expect(store.step()).toBe('otpUnavailable'));
    expect(store.challenge()).toBe('');
    expect(TestBed.inject(Session).authenticated()).toBe(false);
  });
  it('enforces server resend timing before making another OTP request', async () => {
    const request = vi.fn().mockResolvedValue(buildEnvelope(buildOtpRequest()));
    TestBed.configureTestingModule({ providers: [AuthStore, provideRouter([]), { provide: AuthApi, useValue: { request } }] });
    const store = TestBed.inject(AuthStore);
    store.setMode('otp');
    store.run({ action: 'request', credentials: buildCredentials() });
    await vi.waitFor(() => expect(store.busy()).toBe(false));
    store.run({ action: 'request', credentials: buildCredentials() });
    await vi.waitFor(() => expect(store.busy()).toBe(false));
    expect(request).toHaveBeenCalledTimes(1);
  });
  it('expires the verified OTP challenge before allowing password setup', async () => {
    const setPassword = vi.fn();
    TestBed.configureTestingModule({ providers: [AuthStore, provideRouter([]), { provide: AuthApi, useValue: {
      request: vi.fn().mockResolvedValue(buildEnvelope(buildOtpRequest())),
      verify: vi.fn().mockResolvedValue(buildEnvelope(buildChallenge({ expiresIn: 1 }))), setPassword,
    } }] });
    const store = TestBed.inject(AuthStore);
    store.setMode('first');
    store.run({ action: 'request', credentials: buildCredentials() });
    await vi.waitFor(() => expect(store.step()).toBe('verify'));
    store.run({ action: 'verify', credentials: buildCredentials() });
    await vi.waitFor(() => expect(store.step()).toBe('newPassword'));
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 2000);
    store.run({ action: 'setPassword', credentials: buildCredentials() });
    await vi.waitFor(() => expect(store.busy()).toBe(false));
    expect(setPassword).not.toHaveBeenCalled();
    expect(store.challenge()).toBe('');
    vi.restoreAllMocks();
  });
  it('keeps a successful password login unauthenticated until a role is selected', async () => {
    TestBed.configureTestingModule({
      providers: [
        AuthStore,
        provideRouter([{ path: 'auth/roles', children: [] }]),
        {
          provide: AuthApi,
          useValue: { password: vi.fn().mockResolvedValue(buildEnvelope(buildSelection())) },
        },
      ],
    });
    const store = TestBed.inject(AuthStore);
    store.run({ action: 'password', credentials: buildCredentials() });
    await vi.waitFor(() => expect(TestBed.inject(Session).selection()).not.toBeNull());
    expect(TestBed.inject(Session).authenticated()).toBe(false);
  });
});
