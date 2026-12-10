import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import {
  disabled,
  form,
  FormField,
  maxLength,
  readonly,
  submit as submitForm,
  validate,
} from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { schemas } from '../../../../core/api/contract.gen';
import type { AuthMode } from '../../../../core/auth/auth-api';
import { validNationalCode } from '../../../../ui/fields/national-code';
import { asciiDigits } from '../../../../ui/jalali-calendar/jalali-date';
import { OtpInput } from '../../components/otp-input/otp-input';
import { AuthStore } from '../../store/auth.store';

@Component({
  selector: 'vc-auth-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [AuthStore],
  imports: [FormField, NzInputModule, NzButtonModule, NzIconModule, RouterLink, OtpInput],
  templateUrl: './auth-page.html',
})
export class AuthPage {
  readonly store = inject(AuthStore);
  readonly submitted = signal(false);
  readonly credentials = signal({ nationalCode: '', password: '', code: '', confirmation: '' });
  readonly form = form(this.credentials, (path) => {
    readonly(path, { when: () => this.store.busy() });
    disabled(path.code, { when: () => this.store.busy() });
    maxLength(path.nationalCode, 10);
    validate(path.nationalCode, ({ value }) =>
      validNationalCode(value())
        ? null
        : { kind: 'nationalCode', message: 'کد ملی ۱۰ رقمی معتبر وارد کنید.' },
    );
    validate(path.password, ({ value }) => {
      const step = this.store.step();
      if (step !== 'password' && step !== 'newPassword') return null;
      if (!value()) return { kind: 'required', message: 'رمز عبور را وارد کنید.' };
      if (new TextEncoder().encode(value()).length > 72)
        return { kind: 'bytes', message: 'رمز عبور باید حداکثر ۷۲ بایت باشد.' };
      return step === 'newPassword' && value().length < this.minimumPasswordLength
        ? { kind: 'minLength', message: `حداقل ${this.minimumPasswordLength} نویسه لازم است.` }
        : null;
    });
    validate(path.code, ({ value }) =>
      this.store.step() !== 'verify' || /^\d{6}$/.test(asciiDigits(value()))
        ? null
        : { kind: 'otp', message: 'کد تأیید ۶ رقمی را وارد کنید.' },
    );
    validate(path.confirmation, ({ value, valueOf }) =>
      this.store.step() !== 'newPassword' || value() === valueOf(path.password)
        ? null
        : { kind: 'mismatch', message: 'تکرار رمز با رمز جدید یکسان نیست.' },
    );
  });
  readonly confirmation = computed(() => this.credentials().confirmation);
  readonly minimumPasswordLength =
    schemas['SetPasswordDto']?.properties?.['password']?.minLength ?? 8;
  readonly passwordTooShort = computed(
    () => this.credentials().password.length < this.minimumPasswordLength,
  );
  readonly validCode = computed(() => /^\d{6}$/.test(asciiDigits(this.credentials().code)));
  readonly nationalValid = computed(() => validNationalCode(this.credentials().nationalCode));
  readonly passwordTooLong = computed(
    () => new TextEncoder().encode(this.credentials().password).length > 72,
  );
  readonly now = signal(Date.now());
  readonly resendWait = computed(() =>
    Math.max(0, Math.ceil((this.store.resendAt() - this.now()) / 1000)),
  );
  readonly otpWait = computed(() =>
    Math.max(0, Math.ceil((this.store.otpExpiresAt() - this.now()) / 1000)),
  );
  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
    effect(() => {
      this.store.step();
      this.submitted.set(false);
      untracked(() =>
        this.form().reset({ ...this.credentials(), password: '', code: '', confirmation: '' }),
      );
    });
    inject(DestroyRef).onDestroy(() =>
      this.credentials.set({ nationalCode: '', password: '', code: '', confirmation: '' }),
    );
  }
  readonly heading = computed(() =>
    this.store.step() === 'identify'
      ? 'به واچاد خوش آمدید'
      : this.store.step() === 'newPassword'
        ? 'رمز عبور جدید'
        : this.store.mode() === 'forgot'
          ? 'بازیابی دسترسی'
          : this.store.mode() === 'first'
            ? 'خوش آمدید؛ اولین ورود'
            : 'به واچاد خوش آمدید',
  );
  readonly subtitle = computed(() =>
    this.store.step() === 'verify'
      ? 'کد ارسال‌شده به تلفن ثبت‌شده را وارد کنید.'
      : this.store.step() === 'identify'
        ? 'برای شروع، فقط کد ملی خود را وارد کنید.'
        : this.store.step() === 'newPassword'
          ? 'شمارهٔ ثبت‌شده تأیید شد. رمز جدید و تکرار آن را وارد کنید.'
          : 'روش ورود مناسب حساب خود را انتخاب کنید.',
  );
  mode(mode: AuthMode): void {
    this.store.setMode(mode);
    this.submitted.set(false);
    this.form().reset({ ...this.credentials(), password: '', code: '', confirmation: '' });
    if (mode !== 'password') this.resend();
  }
  restart(): void {
    this.store.restart();
    this.form().reset({ nationalCode: '', password: '', code: '', confirmation: '' });
    this.submitted.set(false);
  }
  submit(event: Event): void {
    event.preventDefault();
    this.submitted.set(true);
    if (this.store.busy()) return;
    this.form().markAsTouched();
    if (!this.nationalValid()) {
      this.form.nationalCode().focusBoundControl();
      return;
    }
    const c = {
      ...this.credentials(),
      nationalCode: asciiDigits(this.credentials().nationalCode),
      code: asciiDigits(this.credentials().code),
    };
    const action =
      this.store.step() === 'identify'
        ? 'identify'
        : this.store.step() === 'verify'
          ? 'verify'
          : this.store.step() === 'newPassword'
            ? 'setPassword'
            : this.store.step() === 'password'
              ? 'password'
              : 'request';
    if (action === 'verify' && !this.validCode()) {
      this.form.code().focusBoundControl();
      return;
    }
    if (
      (action === 'password' || action === 'setPassword') &&
      (!c.password || this.passwordTooLong())
    )
      return;
    if (
      action === 'setPassword' &&
      (c.password !== this.confirmation() ||
        this.passwordTooShort() ||
        new TextEncoder().encode(c.password).length > 72)
    )
      return;
    void submitForm(this.form, async () => {
      this.store.run({ action, credentials: c });
    });
  }
  resend(): void {
    this.store.run({
      action: 'request',
      credentials: {
        ...this.credentials(),
        nationalCode: asciiDigits(this.credentials().nationalCode),
      },
    });
  }
}
