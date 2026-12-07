import { inject } from '@angular/core';
import { patchState, signalStore, type, withMethods, withState } from '@ngrx/signals';
import { removeAllEntities, setAllEntities, withEntities } from '@ngrx/signals/entities';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, finalize, pipe, switchMap, takeUntil, tap } from 'rxjs';
import { mapApiError } from '../../../core/api/api-error';
import type { PaginationMetaDto, ReferenceResponseDto } from '../../../core/api/generated-contracts';
import { ReferenceService, type ReferenceKind, type ReferenceQuery } from '../../../core/service/reference.service';
import { SessionService } from '../../../core/service/session.service';
import { clearOnSessionChange } from '../../../core/util/session-scope';

const initialState = {
  loading: false, error: '', meta: null as PaginationMetaDto | null,
  detail: null as ReferenceResponseDto | null, detailLoading: false, detailError: '',
  parentsLoading: false, parentsError: '',
};

/** One instance per visible reference tab; session changes cancel and discard all data. */
export const ReferenceStore = signalStore(
  withState(initialState),
  withEntities<ReferenceResponseDto>(),
  withEntities({ entity: type<ReferenceResponseDto>(), collection: 'parent' }),
  withMethods((store, service = inject(ReferenceService), session = inject(SessionService)) => {
    const clear = () => patchState(store, initialState, removeAllEntities(), removeAllEntities({ collection: 'parent' }));
    clearOnSessionChange(clear);
    return {
      clear,
      loadList: rxMethod<{ kind: ReferenceKind; query: ReferenceQuery }>(pipe(
        switchMap(({ kind, query }) => {
          patchState(store, { loading: true, error: '' }, removeAllEntities());
          return service.list(kind, query).pipe(
            takeUntil(session.requestsCancelled$),
            tap((page) => patchState(store, { meta: page.meta }, setAllEntities(page.items))),
            catchError((error: unknown) => { patchState(store, { error: mapApiError(error).message }); return EMPTY; }),
            finalize(() => patchState(store, { loading: false })),
          );
        }),
      )),
      loadParents: rxMethod<ReferenceKind>(pipe(
        switchMap((kind) => {
          patchState(store, { parentsLoading: true, parentsError: '' }, removeAllEntities({ collection: 'parent' }));
          return service.all(kind).pipe(
            takeUntil(session.requestsCancelled$),
            tap((items) => patchState(store, setAllEntities(items, { collection: 'parent' }))),
            catchError((error: unknown) => { patchState(store, { parentsError: mapApiError(error).message }); return EMPTY; }),
            finalize(() => patchState(store, { parentsLoading: false })),
          );
        }),
      )),
      loadDetail: rxMethod<{ kind: ReferenceKind; id: string } | null>(pipe(
        switchMap((request) => {
          patchState(store, { detail: null, detailLoading: !!request, detailError: '' });
          if (!request) return EMPTY;
          return service.get(request.kind, request.id).pipe(
            takeUntil(session.requestsCancelled$),
            tap((detail) => patchState(store, { detail })),
            catchError((error: unknown) => { patchState(store, { detailError: mapApiError(error).message }); return EMPTY; }),
            finalize(() => patchState(store, { detailLoading: false })),
          );
        }),
      )),
    };
  }),
);
