import { DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NzMessageService } from 'ng-zorro-antd/message';
import { defer, finalize, Observable, takeUntil } from 'rxjs';
import { mapApiError } from '../../../core/api/api-error';
import { SessionService } from '../../../core/service/session.service';

/** Request lifecycle only; the retained drawer controls its markup and feedback. */
export function originalDrawerSave() {
  const session = inject(SessionService);
  const destroyRef = inject(DestroyRef);
  const message = inject(NzMessageService);
  const saving = signal(false);
  return {
    saving: saving.asReadonly(),
    run<T>(request: () => Observable<T>, permission: string, success: (value: T) => void): void {
      if (saving() || !session.hasPermission(permission)) return;
      saving.set(true);
      defer(request).pipe(takeUntil(session.requestsCancelled$), takeUntilDestroyed(destroyRef), finalize(() => saving.set(false))).subscribe({
        next: value => success(value),
        error: (error: unknown) => message.error(mapApiError(error).message),
      });
    },
  };
}
