import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../../environments/environment';
import { AuthService } from './auth';

describe('admin authentication contract', () => {
  let service: AuthService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('posts the actual nationalCode password contract and unwraps the restricted result', async () => {
    const result = firstValueFrom(service.login('0012345679', 'test-only-password'));
    const request = http.expectOne(`${environment.apiUrl}/auth/login/password`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ nationalCode: '0012345679', password: 'test-only-password' });
    request.flush({ success: true, message: '', data: { requiresRoleSelection: true, selectionToken: 'test-proof', expiresIn: 300, roles: [] } });
    expect((await result).requiresRoleSelection).toBe(true);
  });
});
