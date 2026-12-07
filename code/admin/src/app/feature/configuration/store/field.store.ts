import { computed, inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, finalize, map, mergeMap, pipe, tap } from 'rxjs';

import { ResourceState } from '../../../core/model/base';
import { QueryBuilder } from '../../../core/util/query-builder';
import { FieldDto, FieldRequest } from '../model/field.model';
import { FieldService } from '../service/field';
import { clearOnSessionChange } from '../../../core/util/session-scope';

interface FieldState {
  lists: Record<string, ResourceState<FieldDto[], FieldRequest>>;
  details: Record<string, ResourceState<FieldDto>>;
}

const initialState: FieldState = {
  lists: {},
  details: {},
};

export const FieldStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),

  withMethods((store, service = inject(FieldService)) => {
    // Requests stay in flight, but only the latest completion for each storeId may update list state.
    const listRequestTokens = new Map<string, symbol>();
    clearOnSessionChange(() => { listRequestTokens.clear(); patchState(store, initialState); });

    const setListState = (
      storeId: string,
      changes: Partial<ResourceState<FieldDto[], FieldRequest>>,
    ) => {
      patchState(store, (state) => ({
        lists: {
          ...state.lists,
          [storeId]: {
            ...state.lists[storeId],
            ...changes,
          },
        },
      }));
    };

    const setDetailState = (storeId: string, changes: Partial<ResourceState<FieldDto>>) => {
      patchState(store, (state) => ({
        details: {
          ...state.details,
          [storeId]: {
            ...state.details[storeId],
            ...changes,
          },
        },
      }));
    };

    return {
      // LIST
      loadList: rxMethod<{
        storeId: string;
        params: FieldRequest;
      }>(
        pipe(
          map(({ storeId, params }) => {
            const requestToken = Symbol();
            listRequestTokens.set(storeId, requestToken);
            setListState(storeId, {
              loading: true,
              error: null,
              params,
            });

            return { storeId, params, requestToken };
          }),
          mergeMap(({ storeId, params, requestToken }) => {
            const isLatestRequest = () => listRequestTokens.get(storeId) === requestToken;
            const httpParams = new QueryBuilder().addFromObject(params).build();

            return service.list(httpParams).pipe(
              tap((response) => {
                if (isLatestRequest()) {
                  setListState(storeId, {
                    data: response.data,
                    meta: response.meta,
                    error: null,
                  });
                }
              }),
              catchError((error) => {
                if (isLatestRequest()) {
                  setListState(storeId, {
                    data: null,
                    error: error?.message ?? 'Failed to load companies.',
                  });
                }
                return EMPTY;
              }),
              finalize(() => {
                if (isLatestRequest()) {
                  listRequestTokens.delete(storeId);
                  setListState(storeId, { loading: false });
                }
              }),
            );
          }),
        ),
      ),

      loadAll: rxMethod<{ storeId: string; params: FieldRequest }>(pipe(
        tap(({ storeId, params }) => setListState(storeId, { loading: true, error: null, params })),
        mergeMap(({ storeId, params }) => service.all(new QueryBuilder().addFromObject(params).build()).pipe(
          tap(data => setListState(storeId, { data, error: null })),
          catchError((error: unknown) => { setListState(storeId, { data: null, error: 'دریافت والدها ناموفق بود؛ دوباره تلاش کنید.' }); return EMPTY; }),
          finalize(() => setListState(storeId, { loading: false })),
        )),
      )),

      // DETAIL
      loadDetail: rxMethod<{
        storeId: string;
        id: string | number;
      }>(
        pipe(
          tap(({ storeId }) =>
            setDetailState(storeId, {
              loading: true,
              error: null,
            }),
          ),
          mergeMap(({ storeId, id }) =>
            service.get(id).pipe(
              tap((data) => setDetailState(storeId, { data, error: null })),
              catchError((error) => {
                setDetailState(storeId, {
                  data: null,
                  error: error?.message ?? 'Failed to load company.',
                });
                return EMPTY;
              }),
              finalize(() => setDetailState(storeId, { loading: false })),
            ),
          ),
        ),
      ),

      // CLEAR INDIVIDUAL INSTANCES
      clearList(storeId: string) {
        patchState(store, (state) => {
          const lists = { ...state.lists };
          delete lists[storeId];
          return { lists };
        });
      },

      clearDetail(storeId: string) {
        patchState(store, (state) => {
          const details = { ...state.details };
          delete details[storeId];
          return { details };
        });
      },

      selectList(storeId: string) {
        return computed(() => store.lists()[storeId] ?? null);
      },

      selectDetail(storeId: string) {
        return computed(() => store.details()[storeId] ?? null);
      },

      selectListData(storeId: string) {
        return computed(() => store.lists()[storeId]?.data ?? []);
      },
      selectListMeta(storeId: string) {
        return computed(() => store.lists()[storeId]?.meta ?? undefined);
      },

      selectDetailData(storeId: string) {
        return computed(() => store.details()[storeId]?.data ?? null);
      },

      isListLoading(storeId: string) {
        return computed(() => store.lists()[storeId]?.loading ?? false);
      },

      isDetailLoading(storeId: string) {
        return computed(() => store.details()[storeId]?.loading ?? false);
      },

      selectListError(storeId: string) {
        return computed(() => store.lists()[storeId]?.error ?? null);
      },

      selectDetailError(storeId: string) {
        return computed(() => store.details()[storeId]?.error ?? null);
      },
    };
  }),
);
