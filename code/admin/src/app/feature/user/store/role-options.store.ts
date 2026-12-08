import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { removeAllEntities, setAllEntities, upsertEntities, withEntities } from '@ngrx/signals/entities';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, defer, EMPTY, finalize, pipe, switchMap, takeUntil, tap } from 'rxjs';
import { mapApiError } from '../../../core/api/api-error';
import type { RoleResponseDto } from '../../../core/api/generated-contracts';
import { AccessControlService } from '../../../core/access-control/access-control.service';
import { SessionService } from '../../../core/service/session.service';
import { clearOnSessionChange } from '../../../core/util/session-scope';

const PAGE_SIZE = 100;
export const RoleOptionsStore = signalStore(
  withState({ loading: false, error: '', page: 0, totalPages: 0 }), withEntities<RoleResponseDto>(),
  withMethods((store, service = inject(AccessControlService), session = inject(SessionService)) => {
    clearOnSessionChange(() => patchState(store, { loading: false, error: '', page: 0, totalPages: 0 }, removeAllEntities()));
    return { load: rxMethod<number>(pipe(switchMap(page => {
      if (!session.hasPermission('roles.read')) return EMPTY;
      patchState(store, { loading: true, error: '' });
       return defer(() => service.list({ page, limit: PAGE_SIZE })).pipe(takeUntil(session.requestsCancelled$),
        tap(result => patchState(store, { page: result.meta.page, totalPages: result.meta.totalPages }, page === 1 ? setAllEntities(result.items) : upsertEntities(result.items))),
        catchError((error: unknown) => { patchState(store, { error: mapApiError(error).message }); return EMPTY; }), finalize(() => patchState(store, { loading: false })),
      );
    }))) };
  }),
);
