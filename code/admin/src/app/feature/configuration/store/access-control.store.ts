import { inject } from '@angular/core';
import { patchState, signalStore, type, withMethods, withState } from '@ngrx/signals';
import { removeAllEntities, setAllEntities, withEntities } from '@ngrx/signals/entities';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, finalize, pipe, switchMap, takeUntil, tap } from 'rxjs';
import { mapApiError } from '../../../core/api/api-error';
import type { PaginationMetaDto, PermissionResponseDto, RoleDetailResponseDto, RoleResponseDto } from '../../../core/api/generated-contracts';
import { AccessControlService, type RoleQuery } from '../../../core/service/access-control.service';
import { SessionService } from '../../../core/service/session.service';
import { clearOnSessionChange } from '../../../core/util/session-scope';

const initialState = {
  loading: false, error: '', meta: null as PaginationMetaDto | null,
  detail: null as RoleDetailResponseDto | null, detailLoading: false, detailError: '',
  permissionsLoading: false, permissionsError: '',
};

export const AccessControlStore = signalStore(
  withState(initialState),
  withEntities<RoleResponseDto>(),
  withEntities({ entity: type<PermissionResponseDto>(), collection: 'permission' }),
  withMethods((store, service = inject(AccessControlService), session = inject(SessionService)) => {
    const clear = () => patchState(store, initialState, removeAllEntities(), removeAllEntities({ collection: 'permission' }));
    clearOnSessionChange(clear);
    return {
      clear,
      loadList: rxMethod<RoleQuery>(pipe(switchMap((query) => {
        patchState(store, { loading: true, error: '' }, removeAllEntities());
        return service.list(query).pipe(
          takeUntil(session.requestsCancelled$),
          tap((page) => patchState(store, { meta: page.meta }, setAllEntities(page.items))),
          catchError((error: unknown) => { patchState(store, { error: mapApiError(error).message }); return EMPTY; }),
          finalize(() => patchState(store, { loading: false })),
        );
      }))),
      loadDetail: rxMethod<string | null>(pipe(switchMap((id) => {
        patchState(store, { detail: null, detailLoading: !!id, detailError: '' });
        if (!id) return EMPTY;
        return service.get(id).pipe(
          takeUntil(session.requestsCancelled$),
          tap((detail) => patchState(store, { detail })),
          catchError((error: unknown) => { patchState(store, { detailError: mapApiError(error).message }); return EMPTY; }),
          finalize(() => patchState(store, { detailLoading: false })),
        );
      }))),
      loadPermissions: rxMethod<string | undefined>(pipe(switchMap((search) => {
        patchState(store, { permissionsLoading: true, permissionsError: '' }, removeAllEntities({ collection: 'permission' }));
        return service.permissions(search).pipe(
          takeUntil(session.requestsCancelled$),
          tap((items) => patchState(store, setAllEntities(items, { collection: 'permission' }))),
          catchError((error: unknown) => { patchState(store, { permissionsError: mapApiError(error).message }); return EMPTY; }),
          finalize(() => patchState(store, { permissionsLoading: false })),
        );
      }))),
    };
  }),
);
