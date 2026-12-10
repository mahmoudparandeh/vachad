import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { Gateway } from '../api/gateway';
import { buildAuthentication, buildEnvelope, buildSelection } from '../testing/factories';
import { bearerInterceptor } from './http-interceptors';
import { Session } from './session';

describe('API bearer origin boundary', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [
      provideRouter([]), provideHttpClient(withInterceptors([bearerInterceptor])), provideHttpClientTesting(),
    ] });
    TestBed.inject(Session).establish(buildAuthentication());
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('attaches the active bearer to protected requests on the configured absolute API origin', async () => {
    const pending = TestBed.inject(Gateway).call('getApiV1AdminCompanies', {});
    const request = await vi.waitFor(() => TestBed.inject(HttpTestingController)
      .expectOne('http://localhost:5555/api/v1/admin/companies'));
    request.flush(buildEnvelope({ items: [] }));
    await pending;
    expect(request.request.headers.get('Authorization')).toBe('Bearer ' + buildAuthentication().accessToken);
  });

  it('keeps public auth requests free of an earlier account bearer', async () => {
    const pending = TestBed.inject(Gateway).call('postApiV1AdminAuthIdentify', { body: { nationalCode: '0012345679' } });
    const request = await vi.waitFor(() => TestBed.inject(HttpTestingController)
      .expectOne('http://localhost:5555/api/v1/admin/auth/identify'));
    request.flush(buildEnvelope(buildSelection()));
    await pending;
    expect(request.request.headers.has('Authorization')).toBe(false);
  });

  it('never leaks a bearer to another server with the same API path', async () => {
    const pending = firstValueFrom(TestBed.inject(HttpClient).get('https://other.example.test/api/v1/admin/companies'));
    const request = TestBed.inject(HttpTestingController).expectOne('https://other.example.test/api/v1/admin/companies');
    request.flush({});
    await pending;
    expect(request.request.headers.has('Authorization')).toBe(false);
  });
});
