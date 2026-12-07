import { SessionService } from '../../../core/service/session.service';
import { takeUntil } from 'rxjs';
import { mapApiError } from '../../../core/api/api-error';
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, finalize, map, mergeMap, pipe, tap } from 'rxjs';
import { ResourceState } from '../../../core/model/base';
import { QueryBuilder } from '../../../core/util/query-builder';
import { UserDto, UserRequest } from '../model/user.model';
import { UserService } from '../service/user';
import { clearOnSessionChange } from '../../../core/util/session-scope';

interface UserState {
  lists: Record<string, ResourceState<UserDto[], UserRequest>>;
}

const initialState: UserState = { lists: {} };

export const UserStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(UserService)) => {
    const session = inject(SessionService);
    const listRequestTokens = new Map<string, symbol>();
    clearOnSessionChange(() => { listRequestTokens.clear(); patchState(store, initialState); });

    const setListState = (
      storeId: string,
      changes: Partial<ResourceState<UserDto[], UserRequest>>,
    ) =>
      patchState(store, (state) => ({
        lists: {
          ...state.lists,
          [storeId]: { ...state.lists[storeId], ...changes },
        },
      }));

    return {
      loadList: rxMethod<{ storeId: string; params: UserRequest }>(
        pipe(
          map(({ storeId, params }) => {
            const requestToken = Symbol();
            listRequestTokens.set(storeId, requestToken);
            setListState(storeId, { loading: true, error: null, params });
            return { storeId, params, requestToken };
          }),
          mergeMap(({ storeId, params, requestToken }) => {
            const isLatestRequest = () => listRequestTokens.get(storeId) === requestToken;
            const httpParams = new QueryBuilder().addFromObject(params).build();

            return service.list(httpParams).pipe(
              takeUntil(session.requestsCancelled$),
              tap((response) => {
                if (!isLatestRequest()) return;
                setListState(storeId, {
                  data: response.data,
                  meta: response.meta,
                  error: null,
                });
              }),
              catchError((error: unknown) => {
                if (isLatestRequest()) {
                  setListState(storeId, {
                    data: null,
                    error: 'دریافت فهرست کاربران انجام نشد.',
                  });
                }
                return EMPTY;
              }),
              finalize(() => {
                if (!isLatestRequest()) return;
                listRequestTokens.delete(storeId);
                setListState(storeId, { loading: false });
              }),
            );
          }),
        ),
      ),

      selectListData(storeId: string) {
        return computed(() => store.lists()[storeId]?.data ?? []);
      },
      selectListMeta(storeId: string) {
        return computed(() => store.lists()[storeId]?.meta ?? undefined);
      },
      isListLoading(storeId: string) {
        return computed(() => store.lists()[storeId]?.loading ?? false);
      },
      selectListError(storeId: string) {
        return computed(() => store.lists()[storeId]?.error ?? null);
      },
    };
  }),
);
