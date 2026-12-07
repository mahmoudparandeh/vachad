import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { form, FormField, maxLength, minLength, required, submit, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { firstValueFrom } from 'rxjs';
import { mapApiError } from '../../../../core/api/api-error';
import { AuthService } from '../../../../core/auth/auth.service';
import { SessionService } from '../../../../core/service/session.service';
import { fieldError, fieldStatus, isValidNationalId, toEnglishDigits } from '../../../../core/util/auth.helper';
import { AuthShell } from '../../component/auth-shell/auth-shell';

@Component({
  selector: 'app-reset-password',
  imports: [FormField, RouterLink, AuthShell, NzAlertModule, NzButtonModule, NzFormModule, NzInputModule],
  templateUrl: './reset-password.html',
})
export class ResetPassword {
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly message = inject(NzMessageService);
  protected readonly purpose: 'first-login' | 'forgot-password' = inject(ActivatedRoute).snapshot.data['purpose'] === 'first-login' ? 'first-login' : 'forgot-password';
  protected readonly step = signal<'request' | 'verify' | 'password'>('request');
  protected readonly title = computed(() => this.purpose === 'first-login' ? 'اولین ورود و تعیین رمز عبور' : 'بازیابی رمز عبور');
  protected readonly error = signal('');
  protected readonly sending = signal(false);
  protected readonly resendIn = signal(0);
  protected readonly fieldError = fieldError;
  protected readonly fieldStatus = fieldStatus;
  protected readonly nationalCode = signal('');
  private challenge?: { value: string; expiresAt: number };
  private timer?: ReturnType<typeof setInterval>;
  private revision = 0;
  private readonly idModel = signal({ nationalCode: '' });
  protected readonly idForm = form(this.idModel, (path) => {
    required(path.nationalCode, { message: 'کد ملی را وارد کنید.' });
    validate(path.nationalCode, ({ value }) => !value() || isValidNationalId(value()) ? undefined : { kind: 'nationalCode', message: 'کد ملی ده‌رقمی معتبر وارد کنید.' });
  });
  private readonly codeModel = signal({ code: '' });
  protected readonly codeForm = form(this.codeModel, (path) => {
    required(path.code, { message: 'کد تأیید را وارد کنید.' });
    validate(path.code, ({ value }) => !value() || /^\d{4,8}$/.test(toEnglishDigits(value())) ? undefined : { kind: 'code', message: 'کد تأیید ۴ تا ۸ رقمی وارد کنید.' });
  });
  private readonly passwordModel = signal({ password: '', confirm: '' });
  protected readonly passwordForm = form(this.passwordModel, (path) => {
    required(path.password, { message: 'رمز عبور جدید را وارد کنید.' });
    minLength(path.password, 8, { message: 'رمز عبور باید حداقل ۸ نویسه باشد.' });
    maxLength(path.password, 72, { message: 'رمز عبور حداکثر ۷۲ نویسه است.' });
    required(path.confirm, { message: 'تکرار رمز عبور را وارد کنید.' });
    validate(path.confirm, ({ value, valueOf }) => !value() || value() === valueOf(path.password) ? undefined : { kind: 'mismatch', message: 'رمز عبور و تکرار آن برابر نیستند.' });
  });

  constructor() { inject(DestroyRef).onDestroy(() => { this.revision++; clearInterval(this.timer); this.challenge = undefined; }); }

  protected request(event: Event): void {
    event.preventDefault();
    if (this.idForm().submitting()) return;
    void submit(this.idForm, async () => {
      this.nationalCode.set(toEnglishDigits(this.idModel().nationalCode).trim());
      await this.sendOtp();
    });
  }

  protected async sendOtp(): Promise<void> {
    if (this.sending() || this.resendIn() > 0) return;
    const revision = this.revision;
    this.error.set(''); this.sending.set(true);
    try {
      const response = await firstValueFrom(this.auth.requestOtp(this.nationalCode(), this.purpose));
      if (revision !== this.revision) return;
      this.challenge = undefined; this.codeModel.set({ code: '' }); this.step.set('verify');
      clearInterval(this.timer); this.resendIn.set(response.resendAfter);
      this.timer = setInterval(() => {
        this.resendIn.update((value) => Math.max(0, value - 1));
        if (!this.resendIn()) clearInterval(this.timer);
      }, 1000);
    } catch (error) { if (revision === this.revision) this.error.set(mapApiError(error).message); }
    finally { this.sending.set(false); }
  }

  protected verify(event: Event): void {
    event.preventDefault();
    if (this.codeForm().submitting()) return;
    this.error.set('');
    void submit(this.codeForm, async () => {
      const revision = this.revision;
      try {
        const response = await firstValueFrom(this.auth.verifyPasswordOtp(this.nationalCode(), toEnglishDigits(this.codeModel().code).trim(), this.purpose));
        if (revision !== this.revision) return;
        this.challenge = { value: response.challenge, expiresAt: Date.now() + response.expiresIn * 1000 };
        this.step.set('password');
      } catch (error) { if (revision === this.revision) this.error.set(mapApiError(error).message); }
    });
  }

  protected savePassword(event: Event): void {
    event.preventDefault();
    if (this.passwordForm().submitting()) return;
    this.error.set('');
    void submit(this.passwordForm, async () => {
      const revision = this.revision;
      if (!this.challenge || this.challenge.expiresAt <= Date.now()) {
        this.error.set('مهلت تأیید به پایان رسیده است. دوباره کد دریافت کنید.');
        this.challenge = undefined; this.step.set('verify'); return;
      }
      try {
        if (this.purpose === 'first-login') {
          const response = await firstValueFrom(this.auth.setFirstPassword(this.nationalCode(), this.challenge.value, this.passwordModel().password));
          if (revision !== this.revision) return;
          this.challenge = undefined; this.session.setData(response);
          await this.router.navigateByUrl('/auth/select-role');
        } else {
          await firstValueFrom(this.auth.resetPassword(this.nationalCode(), this.challenge.value, this.passwordModel().password));
          if (revision !== this.revision) return;
          this.challenge = undefined;
          this.message.success('رمز عبور تغییر کرد. با رمز جدید وارد شوید.');
          await this.router.navigateByUrl('/auth/login');
        }
      } catch (error) { if (revision === this.revision) this.error.set(mapApiError(error).message); }
    });
  }

  protected restart(): void {
    this.revision++; clearInterval(this.timer); this.challenge = undefined;
    this.resendIn.set(0); this.error.set(''); this.step.set('request');
    this.codeModel.set({ code: '' }); this.passwordModel.set({ password: '', confirm: '' });
  }
}
