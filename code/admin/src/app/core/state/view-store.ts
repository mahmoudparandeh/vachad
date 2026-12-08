import { computed, DestroyRef, inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, defer, EMPTY, finalize, map, mergeMap, Observable, pipe, Subject, takeUntil, tap } from 'rxjs';
import { mapApiError } from '../api/api-error';
import type { ResourceState } from '../model/base';
import type { PaginationMeta } from '../model/pagination';
import { SessionService } from '../service/session.service';
import { clearOnSessionChange } from '../util/session-scope';

interface ViewPage<T> { data: T; meta?: PaginationMeta }
type ViewKey = string | number;
interface ViewSource<T, Q, L> {
  list(query: Q): Observable<ViewPage<L>>;
  all?(query: Q): Observable<L>;
  get(id: string | number): Observable<T>;
}
interface Catalog<T, Q, L> {
  unfiltered(query: Q): boolean;
  upsert(rows: L, item: T): L;
  remove(rows: L, id: string | number): L;
}
const resource = <T, Q = undefined>(): ResourceState<T, Q> => ({ data: null, loading: false, error: null });

/** Keyed presentation snapshots preserve independent tables and lookup instances.
 * Services own mapping and queries; this factory owns only async state and cancellation.
 */
export function viewStore<T, Q, L = T[]>(source: () => ViewSource<T, Q, L>, empty: () => L, catalog?: Catalog<T, Q, L>) {
  const initial = {
    lists: {} as Record<string, ResourceState<L, Q>>,
    details: {} as Record<string, ResourceState<T>>,
    catalogs: {} as Record<string, L | undefined>,
  };
  return signalStore(
    { providedIn: 'root' },
    withState(initial),
    withMethods((store, service = source(), session = inject(SessionService)) => {
      // Templates may select a not-yet-opened nested table repeatedly. Keep its fallback stable.
      const emptyData = empty();
      const pending = new Map<string, Subject<void>>();
      const cancel = (key: string) => { pending.get(key)?.next(); pending.get(key)?.complete(); pending.delete(key); };
      const cancelAll = () => { for (const key of pending.keys()) cancel(key); };
      inject(DestroyRef).onDestroy(cancelAll);
      clearOnSessionChange(() => { cancelAll(); patchState(store, initial); });
      const setList = (id: ViewKey, changes: Partial<ResourceState<L, Q>>) => patchState(store, state => ({ lists: { ...state.lists, [id]: { ...resource<L, Q>(), ...state.lists[id], ...changes } } }));
      const setDetail = (id: ViewKey, changes: Partial<ResourceState<T>>) => patchState(store, state => ({ details: { ...state.details, [id]: { ...resource<T>(), ...state.details[id], ...changes } } }));

      const load = (all: boolean) => rxMethod<{ storeId: ViewKey; params: Q }>(pipe(mergeMap(({ storeId, params }) => {
        const key = `list:${storeId}`;
        cancel(key);
        const cancelled = new Subject<void>();
        pending.set(key, cancelled);
        setList(storeId, { loading: true, error: null, params, meta: undefined });
        const result: Observable<ViewPage<L>> = defer(() => all && service.all ? service.all(params).pipe(map(data => ({ data }))) : service.list(params));
        return result.pipe(
          takeUntil(cancelled), takeUntil(session.requestsCancelled$),
          tap(page => {
            setList(storeId, { data: page.data, meta: page.meta });
            if (!all && catalog?.unfiltered(params)) patchState(store, state => ({ catalogs: { ...state.catalogs, [storeId]: page.data } }));
          }),
          catchError((error: unknown) => { setList(storeId, { data: null, meta: undefined, error: mapApiError(error).message }); return EMPTY; }),
          finalize(() => { if (pending.get(key) === cancelled) { pending.delete(key); cancelled.complete(); setList(storeId, { loading: false }); } }),
        );
      })));
      return {
        loadList: load(false), loadAll: load(true),
        loadDetail: rxMethod<{ storeId: ViewKey; id: string | number }>(pipe(mergeMap(({ storeId, id }) => {
          const key = `detail:${storeId}`;
          cancel(key);
          const cancelled = new Subject<void>();
          pending.set(key, cancelled);
          setDetail(storeId, { data: null, loading: true, error: null });
          return defer(() => service.get(id)).pipe(
            takeUntil(cancelled), takeUntil(session.requestsCancelled$),
            tap(data => setDetail(storeId, { data })),
            catchError((error: unknown) => { setDetail(storeId, { error: mapApiError(error).message }); return EMPTY; }),
            finalize(() => { if (pending.get(key) === cancelled) { pending.delete(key); cancelled.complete(); setDetail(storeId, { loading: false }); } }),
          );
        }))),
        clearList(storeId: ViewKey) {
          cancel(`list:${storeId}`);
          patchState(store, state => { const lists = { ...state.lists }; const catalogs = { ...state.catalogs }; delete lists[storeId]; delete catalogs[storeId]; return { lists, catalogs }; });
        },
        clearDetail(storeId: ViewKey) {
          cancel(`detail:${storeId}`);
          patchState(store, state => { const details = { ...state.details }; delete details[storeId]; return { details }; });
        },
        upsertCatalogItem(storeId: ViewKey, item: T) { const rows = store.catalogs()[storeId]; if (rows && catalog) patchState(store, state => ({ catalogs: { ...state.catalogs, [storeId]: catalog.upsert(rows, item) } })); },
        removeCatalogItem(storeId: ViewKey, id: string | number) { const rows = store.catalogs()[storeId]; if (rows && catalog) patchState(store, state => ({ catalogs: { ...state.catalogs, [storeId]: catalog.remove(rows, id) } })); },
        selectList: (id: ViewKey) => computed(() => store.lists()[id] ?? null),
        selectListData: (id: ViewKey) => computed(() => store.lists()[id]?.data ?? emptyData),
        selectListMeta: (id: ViewKey) => computed(() => store.lists()[id]?.meta),
        selectListError: (id: ViewKey) => computed(() => store.lists()[id]?.error ?? null),
        isListLoading: (id: ViewKey) => computed(() => store.lists()[id]?.loading ?? false),
        selectDetail: (id: ViewKey) => computed(() => store.details()[id] ?? null),
        selectDetailData: (id: ViewKey) => computed(() => store.details()[id]?.data ?? null),
        selectDetailError: (id: ViewKey) => computed(() => store.details()[id]?.error ?? null),
        isDetailLoading: (id: ViewKey) => computed(() => store.details()[id]?.loading ?? false),
        selectCatalogData: (id: ViewKey) => computed(() => store.catalogs()[id] ?? null),
      };
    }),
  );
}
