import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { setAllEntities, withEntities } from '@ngrx/signals/entities';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, defer, EMPTY, exhaustMap, finalize, pipe, switchMap, tap } from 'rxjs';
import {
  SmsApi,
  type SmsLog,
  type SmsLogQuery,
  type SmsRequest,
  type SmsResult,
} from '../../../core/sms/sms-api';
import { appError } from '../../../core/api/app-error';
import { Diagnostics } from '../../../core/diagnostics/diagnostics';
export const SmsStore = signalStore(
  withState({ loading: false, sending: false, error: '', result: null as SmsResult | null }),
  withEntities<SmsLog>(),
  withMethods((store, api = inject(SmsApi), diagnostics = inject(Diagnostics)) => ({
    logs: rxMethod<SmsLogQuery>(
      pipe(
        tap(() => patchState(store, { loading: true, error: '' })),
        switchMap((query) =>
          defer(() => api.logs(query)).pipe(
            tap((logs) => patchState(store, setAllEntities(logs))),
            catchError((error: unknown) => {
              const mapped = appError(error);
              diagnostics.handleError(mapped);
              patchState(store, { error: mapped.message });
              return EMPTY;
            }),
            finalize(() => patchState(store, { loading: false })),
          ),
        ),
      ),
    ),
    send: rxMethod<{ body: SmsRequest; key: string }>(
      pipe(
        exhaustMap((command) =>
          defer(() => {
            patchState(store, { sending: true, error: '', result: null });
            return api.send(command.body, command.key);
          }).pipe(
            tap((result) => patchState(store, { result })),
            catchError((error: unknown) => {
              const mapped = appError(error);
              diagnostics.handleError(mapped);
              patchState(store, { error: mapped.message });
              return EMPTY;
            }),
            finalize(() => patchState(store, { sending: false })),
          ),
        ),
      ),
    ),
  })),
);
