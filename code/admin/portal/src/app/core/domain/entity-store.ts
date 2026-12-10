import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { setAllEntities, withEntities } from '@ngrx/signals/entities';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, defer, EMPTY, pipe, switchMap, tap } from 'rxjs';
import { EntityApi, type EntityRow, INITIAL_META } from './entity-api';
import { appError } from '../api/app-error';
import { Diagnostics } from '../diagnostics/diagnostics';

export function createEntityStore() {
  return signalStore(
    withState({ loading: false, error: '', meta: INITIAL_META }),
    withEntities<EntityRow>(),
    withMethods((store, api = inject(EntityApi), diagnostics = inject(Diagnostics)) => ({
      load: rxMethod<Record<string, unknown>>(
        pipe(
          tap(() => patchState(store, { loading: true, error: '' }, setAllEntities<EntityRow>([]))),
          switchMap((query) =>
            defer(() => api.list(query)).pipe(
              tap((result) =>
                patchState(store, setAllEntities(result.rows), {
                  meta: result.meta,
                  loading: false,
                }),
              ),
              catchError((error: unknown) => {
                const mapped = appError(error);
                diagnostics.handleError(mapped);
                patchState(store, { error: mapped.message, loading: false });
                return EMPTY;
              }),
            ),
          ),
        ),
      ),
    })),
  );
}
export const EntityStore = createEntityStore();
