import { inject, Service } from '@angular/core';
import { map } from 'rxjs';
import { ApiClient } from '../api/api-client';
import type { OtpPurpose } from './model/auth';

@Service()
export class AuthService {
  private readonly api = inject(ApiClient);

  identify(nationalCode: string) {
    return this.api.request('POST /auth/identify', { body: { nationalCode } }).pipe(map((response) => response.data));
  }

  login(nationalCode: string, password: string) {
    return this.api.request('POST /auth/login/password', { body: { nationalCode, password } }).pipe(map((response) => response.data));
  }

  requestOtp(nationalCode: string, purpose: OtpPurpose = 'login') {
    const operation = purpose === 'login' ? 'POST /auth/login/otp/request' : purpose === 'first-login' ? 'POST /auth/first-login/request-otp' : 'POST /auth/forgot-password/request-otp';
    return this.api.request(operation, { body: { nationalCode } }).pipe(map((response) => response.data));
  }

  verifyOtp(nationalCode: string, code: string) {
    return this.api.request('POST /auth/login/otp/verify', { body: { nationalCode, code } }).pipe(map((response) => response.data));
  }

  verifyPasswordOtp(nationalCode: string, code: string, purpose: 'first-login' | 'forgot-password') {
    const operation = purpose === 'first-login' ? 'POST /auth/first-login/verify-otp' : 'POST /auth/forgot-password/verify-otp';
    return this.api.request(operation, { body: { nationalCode, code } }).pipe(map((response) => response.data));
  }

  setFirstPassword(nationalCode: string, challenge: string, password: string) {
    return this.api.request('POST /auth/first-login/set-password', { body: { nationalCode, challenge, password } }).pipe(map((response) => response.data));
  }

  resetPassword(nationalCode: string, challenge: string, password: string) {
    return this.api.request('POST /auth/forgot-password/reset', { body: { nationalCode, challenge, password } });
  }

  selectRole(selectionToken: string, roleId: string) {
    return this.api.request('POST /auth/select-role', { body: { selectionToken, roleId } }).pipe(map((response) => response.data));
  }

  availableRoles() {
    return this.api.request('GET /auth/available-roles').pipe(map((response) => response.data));
  }

  switchRole(roleId: string) {
    return this.api.request('POST /auth/switch-role', { body: { roleId } }).pipe(map((response) => response.data));
  }

  refresh(refreshToken: string) {
    return this.api.request('POST /auth/refresh', { body: { refreshToken } }).pipe(map((response) => response.data));
  }

  me() {
    return this.api.request('GET /auth/me').pipe(map((response) => response.data));
  }

  logout() {
    return this.api.request('POST /auth/logout');
  }

  logoutAll() {
    return this.api.request('POST /auth/logout-all');
  }
}
