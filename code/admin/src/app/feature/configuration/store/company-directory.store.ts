import { inject } from '@angular/core';
import { patchState, signalStore, type, withMethods, withState } from '@ngrx/signals';
import { removeAllEntities, setAllEntities, upsertEntities, withEntities } from '@ngrx/signals/entities';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, finalize, pipe, switchMap, takeUntil, tap } from 'rxjs';
import { mapApiError } from '../../../core/api/api-error';
import type { CompanyResponseDto, CompanyTypeBasedDto, PaginationMetaDto, UserResponseDto } from '../../../core/api/generated-contracts';
import { CompaniesApiService, type CompaniesQuery } from '../../../core/service/companies-api.service';
import { SessionService } from '../../../core/service/session.service';
import { UsersApiService } from '../../../core/service/users-api.service';
import { clearOnSessionChange } from '../../../core/util/session-scope';

const initial = {
  loading: false, error: '', meta: null as PaginationMetaDto | null, board: null as CompanyTypeBasedDto | null,
  detail: null as CompanyResponseDto | null, detailLoading: false, detailError: '',
  parentsLoading: false, parentsError: '', usersLoading: false, usersError: '', usersPage: 0, usersPages: 0,
};
const USER_PAGE_SIZE = 50;
export const CompanyDirectoryStore = signalStore(
  withState(initial), withEntities<CompanyResponseDto>(),
  withEntities({ entity: type<CompanyResponseDto>(), collection: 'parent' }),
  withEntities({ entity: type<UserResponseDto>(), collection: 'user' }),
  withMethods((store, service = inject(CompaniesApiService), users = inject(UsersApiService), session = inject(SessionService)) => {
    const clear = () => patchState(store, initial, removeAllEntities(), removeAllEntities({ collection: 'parent' }), removeAllEntities({ collection: 'user' }));
    clearOnSessionChange(clear);
    return {
      clear,
      load: rxMethod<{ query: CompaniesQuery; mode: 'board' | 'list' }>(pipe(switchMap(({ query, mode }) => {
        patchState(store, { loading: true, error: '', board: null, meta: null }, removeAllEntities());
        if (mode === 'board') {
          const { page: _page, limit: _limit, ...allQuery } = query;
          return service.typeBased(allQuery).pipe(takeUntil(session.requestsCancelled$), tap(board => patchState(store, { board }, setAllEntities(Object.values(board).flat()))), catchError((error: unknown) => { patchState(store, { error: mapApiError(error).message }); return EMPTY; }), finalize(() => patchState(store, { loading: false })));
        }
        return service.list(query).pipe(takeUntil(session.requestsCancelled$), tap(page => patchState(store, { meta: page.meta }, setAllEntities(page.items))), catchError((error: unknown) => { patchState(store, { error: mapApiError(error).message }); return EMPTY; }), finalize(() => patchState(store, { loading: false })));
      }))),
      loadDetail: rxMethod<string | null>(pipe(switchMap(id => {
        patchState(store, { detail: null, detailLoading: !!id, detailError: '' }); if (!id) return EMPTY;
        return service.get(id).pipe(takeUntil(session.requestsCancelled$), tap(detail => patchState(store, { detail })), catchError((error: unknown) => { patchState(store, { detailError: mapApiError(error).message }); return EMPTY; }), finalize(() => patchState(store, { detailLoading: false })));
      }))),
      loadParents: rxMethod<void>(pipe(switchMap(() => {
        patchState(store, { parentsLoading: true, parentsError: '' }, removeAllEntities({ collection: 'parent' }));
        return service.all().pipe(takeUntil(session.requestsCancelled$), tap(items => patchState(store, setAllEntities(items, { collection: 'parent' }))), catchError((error: unknown) => { patchState(store, { parentsError: mapApiError(error).message }); return EMPTY; }), finalize(() => patchState(store, { parentsLoading: false })));
      }))),
      loadUsers: rxMethod<{ page: number; search?: string }>(pipe(switchMap(({ page, search }) => {
        if (!session.hasPermission('users.read')) return EMPTY;
        patchState(store, { usersLoading: true, usersError: '' });
        if (page === 1) patchState(store, removeAllEntities({ collection: 'user' }));
        return users.list({ page, limit: USER_PAGE_SIZE, search, deleted: 'exclude' }).pipe(takeUntil(session.requestsCancelled$), tap(result => patchState(store, { usersPage: result.meta.page, usersPages: result.meta.totalPages }, upsertEntities(result.items, { collection: 'user' }))), catchError((error: unknown) => { patchState(store, { usersError: mapApiError(error).message }); return EMPTY; }), finalize(() => patchState(store, { usersLoading: false })));
      }))),
    };
  }),
);
