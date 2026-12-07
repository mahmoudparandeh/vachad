import { SessionService } from '../../../core/service/session.service';
import { takeUntil } from 'rxjs';
import { mapApiError } from '../../../core/api/api-error';
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, finalize, map, mergeMap, pipe, tap } from 'rxjs';
import { ResourceState } from '../../../core/model/base';
import { QueryBuilder } from '../../../core/util/query-builder';
import { RelatedPersonnelDto, RelatedPersonnelRequest } from '../model/related-personnel.model';
import { RelatedPersonnelService } from '../service/related-personnel';
import { clearOnSessionChange } from '../../../core/util/session-scope';

interface RelatedPersonnelState {
  lists: Record<string, ResourceState<RelatedPersonnelDto[], RelatedPersonnelRequest>>;
}

const initialState: RelatedPersonnelState = { lists: {} };

export const RelatedPersonnelStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, service = inject(RelatedPersonnelService)) => {
    const session = inject(SessionService);
    const listRequestTokens = new Map<string | number, symbol>();
    clearOnSessionChange(() => { listRequestTokens.clear(); patchState(store, initialState); });

    const setListState = (
      storeId: string | number,
      changes: Partial<ResourceState<RelatedPersonnelDto[], RelatedPersonnelRequest>>,
    ) =>
      patchState(store, (state) => ({
        lists: {
          ...state.lists,
          [storeId]: { ...state.lists[storeId], ...changes },
        },
      }));

    return {
      loadList: rxMethod<{ storeId: string | number; params: RelatedPersonnelRequest }>(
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
                  loading: false,
                });
              }),
              catchError((error: unknown) => {
                if (isLatestRequest()) {
                  setListState(storeId, {
                    data: null,
                    error: 'دریافت فهرست همراه پرسنل انجام نشد.',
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

      loadAll: rxMethod<{ storeId: string | number; params: RelatedPersonnelRequest }>(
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

            return service.all(httpParams).pipe(
              takeUntil(session.requestsCancelled$),
              tap((response) => {
                if (!isLatestRequest()) return;
                setListState(storeId, {
                  data: response,
                  meta: undefined,
                  error: null,
                  loading: false,
                });
              }),
              catchError((error: unknown) => {
                if (isLatestRequest()) {
                  setListState(storeId, {
                    data: null,
                    error: 'دریافت فهرست همراه پرسنل انجام نشد.',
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

      selectListData(storeId: string | number) {
        return computed(() => store.lists()[storeId]?.data ?? undefined);
      },
      selectListMeta(storeId: string | number) {
        return computed(() => store.lists()[storeId]?.meta ?? undefined);
      },
      isListLoading(storeId: string | number) {
        return computed(() => store.lists()[storeId]?.loading ?? false);
      },
      selectListError(storeId: string | number) {
        return computed(() => store.lists()[storeId]?.error ?? null);
      },
    };
  }),
);
