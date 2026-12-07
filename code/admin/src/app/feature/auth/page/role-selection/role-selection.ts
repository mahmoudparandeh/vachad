import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { mapApiError } from '../../../../core/api/api-error';
import { SessionService } from '../../../../core/service/session.service';
import { AuthShell } from '../../component/auth-shell/auth-shell';

@Component({
  selector: 'app-role-selection',
  imports: [AuthShell, NzAlertModule, NzButtonModule],
  template: `
    <app-auth-shell heading="انتخاب نقش فعال" subheading="دسترسی شما فقط بر اساس نقشی است که در این مرحله انتخاب می‌کنید. حتی برای یک نقش نیز انتخاب و تأیید لازم است.">
      @if (error()) { <nz-alert nzType="error" class="mb-4 block" [nzMessage]="error()" role="alert" /> }
      @if (!session.selection()?.roles?.length) {
        <nz-alert nzType="warning" nzMessage="هیچ نقش قابل استفاده‌ای در دسترس نیست. با مدیر سامانه تماس بگیرید یا دوباره وارد شوید." />
      } @else {
        <form (submit)="confirm($event)">
          <fieldset [disabled]="session.busy()" class="mb-6 flex flex-col gap-4">
            <legend class="mb-4 !text-base font-medium">نقش‌های اختصاص‌یافته به شما</legend>
            @for (role of session.selection()?.roles; track role.id) {
              <label class="flex min-h-12 cursor-pointer items-center gap-4 rounded-lg border border-slate-200 p-4 focus-within:ring-2 focus-within:ring-brand">
                <input type="radio" name="activeRole" [value]="role.id" [checked]="roleId() === role.id" (change)="roleId.set(role.id)" />
                <span>{{ role.name || role.slug }}</span>
              </label>
            }
          </fieldset>
          <button nz-button nzType="primary" nzSize="large" class="mt-6 w-full" type="submit" [disabled]="!roleId()" [nzLoading]="session.busy()">تأیید نقش و ورود</button>
        </form>
      }
      <button nz-button nzType="text" class="mt-4 w-full" [disabled]="session.busy()" (click)="back()">بازگشت به ورود</button>
    </app-auth-shell>
  `,
})
export class RoleSelection {
  protected readonly session = inject(SessionService);
  private readonly router = inject(Router);
  protected readonly roleId = signal('');
  protected readonly error = signal('');
  protected async confirm(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.roleId() || this.session.busy()) return;
    this.error.set('');
    try {
      await this.session.selectRole(this.roleId());
      if (this.session.isLoggedIn()) await this.router.navigateByUrl('/');
    } catch (error) { this.error.set(mapApiError(error).message); }
  }
  protected back(): void { this.session.expire(); }
}
