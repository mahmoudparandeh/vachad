import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { AuthApi } from './auth-api';
import { buildChallenge, buildCredentials, buildEnvelope, buildOtpRequest, buildSelection } from '../testing/factories';
import { contracts, schemas } from '../api/contract.gen';

describe('Auth request contracts', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('sends normalized nationalCode to the actual generated identify endpoint', async () => {
    const pending = TestBed.inject(AuthApi).identify(' ۰۰۱۲۳۴۵۶۷۹ ');
    const request = await vi.waitFor(() =>
      TestBed.inject(HttpTestingController).expectOne((req) =>
        req.url === 'http://localhost:5555/api/v1/admin/auth/identify',
      ),
    );
    request.flush(buildEnvelope({ flow: 'CONTINUE', methods: ['PASSWORD', 'OTP'] }));
    await pending;
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ nationalCode: '0012345679' });
    expect(contracts.postApiV1AdminAuthIdentify.path).toBe('/api/v1/admin/auth/identify');
    expect(schemas['IdentifyDto']?.required).toEqual(['nationalCode']);
  });

  it('normalizes Arabic national digits without changing the password', async () => {
    const credentials = buildCredentials();
    const pending = TestBed.inject(AuthApi).password(' ٠٠١٢٣٤٥٦٧٩ ', credentials.password);
    const request = await vi.waitFor(() => TestBed.inject(HttpTestingController)
      .expectOne('http://localhost:5555/api/v1/admin/auth/login/password'));
    request.flush(buildEnvelope(buildSelection()));
    await pending;
    expect(request.request.body).toEqual({ nationalCode: credentials.nationalCode, password: credentials.password });
  });

  it.each([
    ['otp', '/login/otp/request'],
    ['first', '/first-login/request-otp'],
    ['forgot', '/forgot-password/request-otp'],
  ] as const)('uses the actual %s OTP request DTO', async (mode, path) => {
    const pending = TestBed.inject(AuthApi).request(mode, '۰۰۱۲۳۴۵۶۷۹');
    const request = await vi.waitFor(() => TestBed.inject(HttpTestingController)
      .expectOne('http://localhost:5555/api/v1/admin/auth' + path));
    request.flush(buildEnvelope(buildOtpRequest()));
    await pending;
    expect(request.request.body).toEqual({ nationalCode: buildCredentials().nationalCode });
  });

  it.each([
    ['otp', '/login/otp/verify'],
    ['first', '/first-login/verify-otp'],
    ['forgot', '/forgot-password/verify-otp'],
  ] as const)('sends normalized code and nationalCode for %s verification', async (mode, path) => {
    const pending = TestBed.inject(AuthApi).verify(mode, '۰۰۱۲۳۴۵۶۷۹', ' ١٢٣٤٥٦ ');
    const request = await vi.waitFor(() => TestBed.inject(HttpTestingController)
      .expectOne('http://localhost:5555/api/v1/admin/auth' + path));
    request.flush(buildEnvelope(buildChallenge()));
    await pending;
    expect(request.request.body).toEqual({ nationalCode: buildCredentials().nationalCode, code: buildCredentials().code });
  });

  it.each([
    ['first', '/first-login/set-password'],
    ['forgot', '/forgot-password/reset'],
  ] as const)('preserves challenge and password for %s setup', async (mode, path) => {
    const credentials = buildCredentials();
    const challenge = buildChallenge();
    const pending = TestBed.inject(AuthApi).setPassword(mode, '۰۰۱۲۳۴۵۶۷۹', challenge.challenge, credentials.password);
    const request = await vi.waitFor(() => TestBed.inject(HttpTestingController)
      .expectOne('http://localhost:5555/api/v1/admin/auth' + path));
    request.flush(buildEnvelope(buildSelection()));
    await pending;
    expect(request.request.body).toEqual({ nationalCode: credentials.nationalCode, challenge: challenge.challenge, password: credentials.password });
  });
});
