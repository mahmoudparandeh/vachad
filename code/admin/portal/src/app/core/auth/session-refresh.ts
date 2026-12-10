import { inject, Service } from '@angular/core';
import { Router } from '@angular/router';
import { Gateway } from '../api/gateway';
import { Session } from './session';

@Service()
export class SessionRefresh {
  private readonly gateway = inject(Gateway);
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  private flight: Promise<boolean> | null = null;

  refresh(): Promise<boolean> {
    if (this.flight) return this.flight;
    this.flight = this.perform().finally(() => {
      this.flight = null;
    });
    return this.flight;
  }
  private async perform(): Promise<boolean> {
    const refreshToken = this.session.refreshToken();
    const revision = this.session.revision();
    if (!refreshToken) return false;
    try {
      const result = await this.gateway.call('postApiV1AdminAuthRefresh', {
        body: { refreshToken },
      });
      if (this.session.revision() !== revision) return false;
      if ('requiresRoleSelection' in result.data) {
        this.session.choose(result.data);
        await this.router.navigateByUrl('/auth/roles');
        return false;
      }
      this.session.rotate(result.data);
      const me = await this.gateway.call('getApiV1AdminAuthMe', {});
      if (this.session.revision() !== revision) return false;
      this.session.updateMe(me.data);
      return true;
    } catch {
      // خطای HTTP در رهگیر، بدون اطلاعات حساس گزارش می‌شود.
      if (this.session.revision() !== revision) return false;
      this.session.clear();
      await this.router.navigateByUrl('/auth/login');
      return false;
    }
  }
}
