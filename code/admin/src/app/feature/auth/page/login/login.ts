import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import {
  form,
  FormField,
  maxLength,
  minLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { firstValueFrom } from 'rxjs';
import { mapApiError } from '../../../../core/api/api-error';
import { AuthService } from '../../../../core/auth/auth.service';
import { SessionService } from '../../../../core/service/session.service';
import {
  fieldError,
  fieldStatus,
  isValidNationalId,
  toEnglishDigits,
} from '../../../../core/util/auth.helper';
import { IconComponent } from '../../../../ui/icon/icon.component';
import { AuthShell } from '../../component/auth-shell/auth-shell';

@Component({
  selector: 'app-login',
  imports: [
    FormField,
    RouterLink,
    NzAlertModule,
    NzButtonModule,
    NzFormModule,
    NzInputModule,
    AuthShell,
    IconComponent,
  ],
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  protected readonly fieldError = fieldError;
  protected readonly fieldStatus = fieldStatus;
  protected readonly step = signal<'identify' | 'credentials' | 'otp' | 'password-setup'>(
    'identify',
  );
  protected readonly nationalCode = signal('');
  protected readonly methods = signal<string[]>([]);
  protected readonly error = signal('');
  protected readonly sending = signal(false);
  protected readonly resendIn = signal(0);
  protected readonly title = computed(() =>
    this.step() === 'identify'
      ? 'ورود به پنل مدیریت'
      : this.step() === 'credentials'
        ? 'انتخاب روش ورود'
        : this.step() === 'password-setup'
          ? 'تعیین رمز اولین ورود'
          : 'تأیید کد یک‌بار مصرف',
  );
  private setupChallenge?: { value: string; expiresAt: number };
  private timer?: ReturnType<typeof setInterval>;
  private revision = 0;
  private readonly idModel = signal({ nationalCode: '' });
  protected readonly idForm = form(this.idModel, (path) => {
    required(path.nationalCode, { message: 'کد ملی را وارد کنید.' });
    validate(path.nationalCode, ({ value }) =>
      !value() || isValidNationalId(value())
        ? undefined
        : { kind: 'nationalCode', message: 'کد ملی ده‌رقمی معتبر وارد کنید.' },
    );
  });
  private readonly passwordModel = signal({ password: '' });
  protected readonly passwordForm = form(this.passwordModel, (path) => {
    required(path.password, { message: 'رمز عبور را وارد کنید.' });
    maxLength(path.password, 72, { message: 'رمز عبور حداکثر ۷۲ نویسه است.' });
  });
  private readonly codeModel = signal({ code: '' });
  protected readonly codeForm = form(this.codeModel, (path) => {
    required(path.code, { message: 'کد تأیید را وارد کنید.' });
    minLength(path.code, 4, { message: 'کد تأیید کامل نیست.' });
    maxLength(path.code, 8, { message: 'کد تأیید معتبر نیست.' });
    validate(path.code, ({ value }) =>
      !value() || /^\d{4,8}$/.test(toEnglishDigits(value()))
        ? undefined
        : { kind: 'code', message: 'کد تأیید باید فقط شامل رقم باشد.' },
    );
  });
  private readonly setupModel = signal({ password: '', confirm: '' });
  protected readonly setupForm = form(this.setupModel, (path) => {
    required(path.password, { message: 'رمز عبور را وارد کنید.' });
    minLength(path.password, 8, { message: 'رمز عبور باید حداقل ۸ نویسه باشد.' });
    maxLength(path.password, 72, { message: 'رمز عبور حداکثر ۷۲ نویسه است.' });
    required(path.confirm, { message: 'تکرار رمز عبور را وارد کنید.' });
    validate(path.confirm, ({ value, valueOf }) =>
      !value() || value() === valueOf(path.password)
        ? undefined
        : { kind: 'mismatch', message: 'رمز عبور و تکرار آن برابر نیستند.' },
    );
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.revision++;
      clearInterval(this.timer);
      this.setupChallenge = undefined;
    });
  }

  protected identify(event: Event): void {
    event.preventDefault();
    if (this.idForm().submitting()) return;
    this.error.set('');
    void submit(this.idForm, async () => {
      const revision = ++this.revision;
      const code = toEnglishDigits(this.idModel().nationalCode).trim();
      try {
        const response = await firstValueFrom(this.auth.identify(code));
        if (revision !== this.revision) return;
        this.nationalCode.set(code);
        this.methods.set(response.methods);
        this.step.set('credentials');
      } catch (error) {
        if (revision === this.revision) this.error.set(mapApiError(error).message);
      }
    });
  }

  protected passwordLogin(event: Event): void {
    event.preventDefault();
    if (this.passwordForm().submitting() || this.sending()) return;
    this.error.set('');
    void submit(this.passwordForm, async () => {
      const revision = this.revision;
      try {
        const response = await firstValueFrom(
          this.auth.login(this.nationalCode(), this.passwordModel().password),
        );
        if (revision !== this.revision) return;
        this.session.setData(response);
        await this.router.navigateByUrl('/auth/select-role');
      } catch (error) {
        if (revision === this.revision) this.error.set(mapApiError(error).message);
      }
    });
  }

  protected async sendOtp(): Promise<void> {
    if (this.sending() || this.resendIn() > 0 || this.passwordForm().submitting()) return;
    const revision = this.revision;
    this.error.set('');
    this.sending.set(true);
    try {
      const response = await firstValueFrom(this.auth.requestOtp(this.nationalCode()));
      if (revision !== this.revision) return;
      this.step.set('otp');
      this.codeModel.set({ code: '' });
      clearInterval(this.timer);
      this.resendIn.set(response.resendAfter);
      this.timer = setInterval(() => {
        this.resendIn.update((value) => Math.max(0, value - 1));
        if (!this.resendIn()) clearInterval(this.timer);
      }, 1000);
    } catch (error) {
      if (revision === this.revision) this.error.set(mapApiError(error).message);
    } finally {
      this.sending.set(false);
    }
  }

  protected verifyOtp(event: Event): void {
    event.preventDefault();
    if (this.codeForm().submitting()) return;
    this.error.set('');
    void submit(this.codeForm, async () => {
      const revision = this.revision;
      try {
        const response = await firstValueFrom(
          this.auth.verifyOtp(this.nationalCode(), toEnglishDigits(this.codeModel().code).trim()),
        );
        if (revision !== this.revision) return;
        if ('requiresRoleSelection' in response) {
          this.session.setData(response);
          await this.router.navigateByUrl('/auth/select-role');
        } else {
          this.setupChallenge = {
            value: response.challenge,
            expiresAt: Date.now() + response.expiresIn * 1000,
          };
          this.step.set('password-setup');
        }
      } catch (error) {
        if (revision === this.revision) this.error.set(mapApiError(error).message);
      }
    });
  }

  protected setupPassword(event: Event): void {
    event.preventDefault();
    if (this.setupForm().submitting()) return;
    this.error.set('');
    void submit(this.setupForm, async () => {
      if (!this.setupChallenge || this.setupChallenge.expiresAt <= Date.now()) {
        this.error.set('مهلت تأیید به پایان رسید. دوباره وارد شوید.');
        this.setupChallenge = undefined;
        return;
      }
      const revision = this.revision;
      try {
        const response = await firstValueFrom(
          this.auth.setFirstPassword(
            this.nationalCode(),
            this.setupChallenge.value,
            this.setupModel().password,
          ),
        );
        if (revision !== this.revision) return;
        this.setupChallenge = undefined;
        this.session.setData(response);
        await this.router.navigateByUrl('/auth/select-role');
      } catch (error) {
        if (revision === this.revision) this.error.set(mapApiError(error).message);
      }
    });
  }

  protected restart(): void {
    this.revision++;
    clearInterval(this.timer);
    this.resendIn.set(0);
    this.error.set('');
    this.passwordModel.set({ password: '' });
    this.codeModel.set({ code: '' });
    this.setupChallenge = undefined;
    this.setupModel.set({ password: '', confirm: '' });
    this.step.set('identify');
  }
}
