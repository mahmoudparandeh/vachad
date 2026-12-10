import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, defer, EMPTY, exhaustMap, finalize, pipe } from 'rxjs';
import { AuthApi, type AuthMode } from '../../../core/auth/auth-api';
import { schemas } from '../../../core/api/contract.gen';
import { Session } from '../../../core/auth/session';
import { appError } from '../../../core/api/app-error';
import { Diagnostics } from '../../../core/diagnostics/diagnostics';

interface Credentials {
  nationalCode: string;
  password: string;
  code: string;
}
export type AuthCommand =
  | { action: 'identify' | 'password' | 'request' | 'verify' | 'setPassword'; credentials: Credentials }
  | { action: 'select'; roleId: string };
const INITIAL = {
  mode: 'password' as AuthMode,
  step: 'identify',
  nationalCode: '',
  methods: [] as string[],
  busy: false,
  error: '',
  notice: '',
  challenge: '',
  challengeExpiresAt: 0,
  passwordError: '',
  resendAt: 0,
  otpExpiresAt: 0,
};
const SECOND_MS = 1000;
export const AuthStore = signalStore(
  withState(INITIAL),
  withMethods(
    (
      store,
      api = inject(AuthApi),
      session = inject(Session),
      router = inject(Router),
      diagnostics = inject(Diagnostics),
    ) => {
      let epoch = 0;
      return {
      setMode(mode: AuthMode): void {
        epoch++;
        patchState(store, {
          ...INITIAL,
          mode,
          nationalCode: store.nationalCode(),
          methods: store.methods(),
          step: mode === 'password' ? 'password' : 'request',
        });
      },
      restart(): void {
        epoch++;
        patchState(store, INITIAL);
        session.clear();
      },
      run: rxMethod<AuthCommand>(
        pipe(
          exhaustMap((command) =>
            defer(async () => {
              const current = epoch;
              const stillCurrent = () => current === epoch;
              patchState(store, { busy: true, error: '', notice: '', passwordError: '' });
              if (command.action === 'select') {
                await api.select(command.roleId);
                if (stillCurrent() && session.authenticated()) await router.navigateByUrl('/overview');
                return;
              }
              const { nationalCode, password, code } = command.credentials;
              if (command.action === 'identify') {
                session.clear();
                const result = await api.identify(nationalCode);
                if (!stillCurrent()) return;
                patchState(store, {
                  nationalCode,
                  methods: result.data.methods,
                  step: 'password',
                });
              } else if (command.action === 'password') {
                const result = await api.password(nationalCode, password);
                if (!stillCurrent()) return;
                session.choose(result.data);
                await router.navigateByUrl('/auth/roles');
              } else if (command.action === 'request') {
                if (Date.now() < store.resendAt()) return;
                const result = await api.request(store.mode(), nationalCode);
                if (!stillCurrent()) return;
                patchState(store, {
                  step: 'verify',
                  challenge: '',
                  challengeExpiresAt: 0,
                  resendAt: Date.now() + result.data.resendAfter * SECOND_MS,
                  otpExpiresAt: Date.now() + result.data.expiresIn * SECOND_MS,
                  notice: 'اگر حساب واجد شرایط باشد، کد تأیید ارسال شده است.',
                });
              } else if (command.action === 'verify') {
                if (store.step() !== 'verify' || Date.now() >= store.otpExpiresAt()) {
                  patchState(store, { error: 'اعتبار کد پایان یافته است. کد تازه دریافت کنید.' });
                  return;
                }
                const result = await api.verify(store.mode(), nationalCode, code);
                if (!stillCurrent()) return;
                if ('requiresRoleSelection' in result.data) {
                  session.choose(result.data);
                  await router.navigateByUrl('/auth/roles');
                } else if (store.mode() === 'otp') {
                  patchState(store, {
                    step: 'otpUnavailable',
                    error: 'ورود پیامکی برای حساب بدون رمز در سرویس فعلی تکمیل نمی‌شود. برای این حساب، تنظیم رمز نخستین ورود در دسترس است.',
                  });
                } else {
                  patchState(store, {
                    challenge: result.data.challenge,
                    challengeExpiresAt: Date.now() + result.data.expiresIn * SECOND_MS,
                    step: 'newPassword',
                  });
                }
              } else {
                if (!store.challenge() || store.step() !== 'newPassword' || Date.now() >= store.challengeExpiresAt()) {
                  patchState(store, { challenge: '', step: 'request', error: 'مجوز تنظیم رمز منقضی شده است. دوباره کد تأیید دریافت کنید.' });
                  return;
                }
                const minimum = schemas['SetPasswordDto']?.properties?.['password']?.minLength ?? 8;
                if (password.length < minimum || new TextEncoder().encode(password).length > 72) return;
                const result = await api.setPassword(
                  store.mode(),
                  nationalCode,
                  store.challenge(),
                  password,
                );
                if (!stillCurrent()) return;
                patchState(store, { challenge: '', challengeExpiresAt: 0 });
                if (result.kind === 'roles') {
                  session.choose(result.data);
                  await router.navigateByUrl('/auth/roles');
                } else {
                  patchState(store, {
                    mode: 'password', step: 'password',
                    notice: 'رمز عبور تغییر کرد؛ در حال ادامهٔ ورود با رمز جدید.',
                  });
                  const login = await api.password(nationalCode, password);
                  if (!stillCurrent()) return;
                  session.choose(login.data);
                  await router.navigateByUrl('/auth/roles');
                }
              }
            }).pipe(
              catchError((error: unknown) => {
                const mapped = appError(error);
                diagnostics.handleError(mapped);
                patchState(store, {
                    error:
                    error instanceof Error && error.message === 'ROLE_SELECTION_EXPIRED'
                      ? 'مهلت انتخاب نقش پایان یافت. دوباره وارد شوید.'
                      : mapped.message,
                    passwordError: mapped.fields.some((field) => field.field === 'password')
                      ? 'رمز با سیاست فعلی سرویس سازگار نیست. حداقل طول و سقف ۷۲ بایت را بررسی کنید.'
                      : '',
                });
                return EMPTY;
              }),
              finalize(() => patchState(store, { busy: false })),
            ),
          ),
        ),
      ),
      };
    },
  ),
);
