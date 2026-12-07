import { computed, inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, finalize, map, mergeMap, pipe, tap } from 'rxjs';

import { ResourceState } from '../../../core/model/base';
import { QueryBuilder } from '../../../core/util/query-builder';
import { CompanyDto, CompanyLevelType, CompanyRequest } from '../model/company.model';
import { CompanyService } from '../service/company';
import { clearOnSessionChange } from '../../../core/util/session-scope';

interface CompanyState {
  lists: Record<string, ResourceState<Record<CompanyLevelType, CompanyDto[]>, CompanyRequest>>;
  catalogs: Record<string, Record<CompanyLevelType, CompanyDto[]> | undefined>;
  details: Record<string, ResourceState<CompanyDto>>;
}

const initialState: CompanyState = {
  lists: {},
  catalogs: {},
  details: {},
};

export const CompanyStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),

  withMethods((store, service = inject(CompanyService)) => {
    // Requests stay in flight, but only the latest completion for each storeId may update list state.
    const listRequestTokens = new Map<string, symbol>();
    clearOnSessionChange(() => { listRequestTokens.clear(); patchState(store, initialState); });

    const hasFilters = (params: CompanyRequest): boolean =>
      Boolean(params.search || params.phoneNumber) ||
      params.status !== undefined ||
      (params.parentId?.length ?? 0) > 0 ||
      (params.representatives?.length ?? 0) > 0;

    const setListState = (
      storeId: string,
      changes: Partial<ResourceState<Record<CompanyLevelType, CompanyDto[]>, CompanyRequest>>,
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

    const setDetailState = (storeId: string, changes: Partial<ResourceState<CompanyDto>>) => {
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
        params: CompanyRequest;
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
                  setListState(storeId, { data: response, error: null });
                  // The list endpoint returns every company in grouped object mode. Keep its
                  // unfiltered result for selectors while filtered table loads continue.
                  if (!hasFilters(params)) {
                    patchState(store, (state) => ({
                      catalogs: { ...state.catalogs, [storeId]: response },
                    }));
                  }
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
          const catalogs = { ...state.catalogs };
          delete lists[storeId];
          delete catalogs[storeId];
          return { lists, catalogs };
        });
      },

      upsertCatalogCompany(storeId: string, company: CompanyDto) {
        const catalog = store.catalogs()[storeId];
        if (!catalog) return;

        const next: Record<CompanyLevelType, CompanyDto[]> = {
          1: (catalog[1] ?? []).filter((item) => item.id !== company.id),
          2: (catalog[2] ?? []).filter((item) => item.id !== company.id),
          3: (catalog[3] ?? []).filter((item) => item.id !== company.id),
          4: (catalog[4] ?? []).filter((item) => item.id !== company.id),
        };
        next[company.type] = [...next[company.type], company];

        patchState(store, (state) => ({
          catalogs: { ...state.catalogs, [storeId]: next },
        }));
      },

      removeCatalogCompany(storeId: string, companyId: string | number) {
        const catalog = store.catalogs()[storeId];
        if (!catalog) return;

        const next: Record<CompanyLevelType, CompanyDto[]> = {
          1: (catalog[1] ?? []).filter((company) => company.id !== companyId),
          2: (catalog[2] ?? []).filter((company) => company.id !== companyId),
          3: (catalog[3] ?? []).filter((company) => company.id !== companyId),
          4: (catalog[4] ?? []).filter((company) => company.id !== companyId),
        };

        patchState(store, (state) => ({
          catalogs: { ...state.catalogs, [storeId]: next },
        }));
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
        return computed(() => store.lists()[storeId]?.data ?? null);
      },

      selectCatalogData(storeId: string) {
        return computed(() => store.catalogs()[storeId] ?? null);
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
