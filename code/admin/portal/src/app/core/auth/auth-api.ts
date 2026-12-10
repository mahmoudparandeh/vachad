import { inject, Service } from '@angular/core';
import { Gateway } from '../api/gateway';
import { Session } from './session';
import { SessionRefresh } from './session-refresh';
import { Diagnostics } from '../diagnostics/diagnostics';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { normalizeAuthDigits } from './auth-input';
export type AuthMode = 'password' | 'otp' | 'first' | 'forgot';

@Service()
export class AuthApi {
  private readonly gateway = inject(Gateway);
  private readonly session = inject(Session);
  private readonly refresh = inject(SessionRefresh);
  private readonly diagnostics = inject(Diagnostics);
  private readonly router = inject(Router);
  constructor() {
    this.session.expired$.pipe(takeUntilDestroyed()).subscribe(() => {
      void this.router.navigateByUrl('/auth/login');
    });
  }
  async restore(): Promise<void> {
    if (!this.session.restore()) return;
    try {
      if (this.session.accessExpired()) await this.refresh.refresh();
      else await this.me();
    } catch (error) {
      this.diagnostics.handleError(error);
      this.session.clear();
    }
  }
  password(nationalCode: string, password: string) {
    return this.gateway.call('postApiV1AdminAuthLoginPassword', {
      body: { nationalCode: normalizeAuthDigits(nationalCode), password },
    });
  }
  identify(nationalCode: string) {
    return this.gateway.call('postApiV1AdminAuthIdentify', {
      body: { nationalCode: normalizeAuthDigits(nationalCode) },
    });
  }
  request(mode: AuthMode, nationalCode: string) {
    const operation =
      mode === 'first'
        ? 'postApiV1AdminAuthFirstLoginRequestOtp'
        : mode === 'forgot'
          ? 'postApiV1AdminAuthForgotPasswordRequestOtp'
          : 'postApiV1AdminAuthLoginOtpRequest';
    return this.gateway.call(operation, { body: { nationalCode: normalizeAuthDigits(nationalCode) } });
  }
  verify(mode: AuthMode, nationalCode: string, code: string) {
    const operation =
      mode === 'first'
        ? 'postApiV1AdminAuthFirstLoginVerifyOtp'
        : mode === 'forgot'
          ? 'postApiV1AdminAuthForgotPasswordVerifyOtp'
          : 'postApiV1AdminAuthLoginOtpVerify';
    return this.gateway.call(operation, {
      body: { nationalCode: normalizeAuthDigits(nationalCode), code: normalizeAuthDigits(code) },
    });
  }
  async setPassword(mode: AuthMode, nationalCode: string, challenge: string, password: string) {
    if (mode === 'forgot') {
      await this.gateway.call('postApiV1AdminAuthForgotPasswordReset', {
        body: { nationalCode: normalizeAuthDigits(nationalCode), challenge, password },
      });
      return { kind: 'reset' as const };
    }
    const response = await this.gateway.call('postApiV1AdminAuthFirstLoginSetPassword', {
      body: { nationalCode: normalizeAuthDigits(nationalCode), challenge, password },
    });
    return { kind: 'roles' as const, data: response.data };
  }
  async select(roleId: string): Promise<void> {
    const revision = this.session.revision();
    const selection = this.session.selection();
    if (!selection || Date.now() >= this.session.selectionExpiresAt()) {
      this.session.clear();
      throw new Error('ROLE_SELECTION_EXPIRED');
    }
    if (!selection.roles.some((role) => role.id === roleId))
      throw new Error('INVALID_ROLE_SELECTION');
    const response = await this.gateway.call('postApiV1AdminAuthSelectRole', {
      body: { roleId, selectionToken: selection.selectionToken },
    });
    if (this.session.revision() !== revision) return;
    this.session.establish(response.data);
    await this.me();
  }
  async me(): Promise<void> {
    const revision = this.session.revision();
    const result = await this.gateway.call('getApiV1AdminAuthMe', {});
    if (this.session.revision() !== revision) return;
    this.session.updateMe(result.data);
  }
  async availableRoles(): Promise<void> {
    const result = await this.gateway.call('getApiV1AdminAuthAvailableRoles', {});
    this.session.updateRoles(result.data);
  }
  async switchRole(roleId: string): Promise<void> {
    const revision = this.session.revision();
    const result = await this.gateway.call('postApiV1AdminAuthSwitchRole', { body: { roleId } });
    if (this.session.revision() !== revision) return;
    this.session.establish(result.data);
    await this.me();
  }
  async logout(all = false): Promise<void> {
    try {
      await this.gateway.call(all ? 'postApiV1AdminAuthLogoutAll' : 'postApiV1AdminAuthLogout', {});
    } finally {
      this.session.clear();
    }
  }
}
