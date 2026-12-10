import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import type { AppEnvironment } from '../../../environments/environment.model';
import { API_ENVIRONMENT, apiBaseUrl } from './api-config';
import { Gateway } from './gateway';
import { buildEnvelope } from '../testing/factories';

function buildEnvironment(overrides: Partial<AppEnvironment> = {}): AppEnvironment {
  return { production: false, apiBaseUrl: 'http://localhost:5555', ...overrides };
}

describe('Direct API environment configuration', () => {
  it.each(['', '/api/v1', 'https://api.example.test/api/v1', 'https://api.example.test/?token=x'])
    ('rejects an absent origin or API path before any network request: %s', (apiBaseUrlValue) => {
      expect(() => apiBaseUrl(buildEnvironment({ apiBaseUrl: apiBaseUrlValue }))).toThrow();
    });

  it('uses the selected environment origin and preserves the generated API prefix exactly once', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), {
        provide: API_ENVIRONMENT,
        useValue: buildEnvironment({ production: true, apiBaseUrl: 'https://api.example.test/' }),
      }],
    });
    const pending = TestBed.inject(Gateway).call('postApiV1AdminAuthIdentify', {
      body: { nationalCode: '0012345679' },
    });
    const http = TestBed.inject(HttpTestingController);
    const request = await vi.waitFor(() => http.expectOne('https://api.example.test/api/v1/admin/auth/identify'));
    request.flush(buildEnvelope({ flow: 'CONTINUE', methods: ['PASSWORD', 'OTP'] }));
    await pending;
    http.verify();
  });
});
