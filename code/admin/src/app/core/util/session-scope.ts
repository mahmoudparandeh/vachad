import { inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SessionService } from '../service/session.service';

/** Register inside the store's injection context so old role data cannot survive a session change. */
export function clearOnSessionChange(clear: () => void): void {
  inject(SessionService).contextChanged$.pipe(takeUntilDestroyed()).subscribe(clear);
}
