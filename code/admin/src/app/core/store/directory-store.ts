import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { removeAllEntities, setAllEntities, withEntities } from '@ngrx/signals/entities';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, finalize, Observable, pipe, switchMap, takeUntil, tap } from 'rxjs';
import { mapApiError } from '../api/api-error';
import type { PaginationMetaDto } from '../api/generated-contracts';
import { SessionService } from '../service/session.service';
import { clearOnSessionChange } from '../util/session-scope';

/** The existing list/detail SignalStore lifecycle, shared by the business directories. */
export function directoryStore<TEntity extends { id: string }, TQuery>(transport: () => {
  list(query: TQuery): Observable<{ items: TEntity[]; meta: PaginationMetaDto }>;
  get(id: string): Observable<TEntity>;
}) {
  const initial = { loading: false, error: '', meta: null as PaginationMetaDto | null, detail: null as TEntity | null, detailLoading: false, detailError: '' };
  return signalStore(
    withState(initial), withEntities<TEntity>(),
    withMethods((store, service = transport(), session = inject(SessionService)) => {
      const clear = () => patchState(store, initial, removeAllEntities());
      clearOnSessionChange(clear);
      return {
        clear,
        loadList: rxMethod<TQuery>(pipe(switchMap(query => {
          patchState(store, { loading: true, error: '', meta: null }, removeAllEntities());
          return service.list(query).pipe(takeUntil(session.requestsCancelled$),
            tap(page => patchState(store, { meta: page.meta }, setAllEntities(page.items))),
            catchError((error: unknown) => { patchState(store, { error: mapApiError(error).message }); return EMPTY; }),
            finalize(() => patchState(store, { loading: false })),
          );
        }))),
        loadDetail: rxMethod<string | null>(pipe(switchMap(id => {
          patchState(store, { detail: null, detailLoading: !!id, detailError: '' });
          if (!id) return EMPTY;
          return service.get(id).pipe(takeUntil(session.requestsCancelled$),
            tap(detail => patchState(store, { detail })),
            catchError((error: unknown) => { patchState(store, { detailError: mapApiError(error).message }); return EMPTY; }),
            finalize(() => patchState(store, { detailLoading: false })),
          );
        }))),
      };
    }),
  );
}
