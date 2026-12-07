import { inject } from '@angular/core';
import { patchState, signalStore, type, withMethods, withState } from '@ngrx/signals';
import { removeAllEntities, setAllEntities, withEntities } from '@ngrx/signals/entities';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, finalize, pipe, switchMap, takeUntil, tap } from 'rxjs';
import { mapApiError } from '../../../core/api/api-error';
import type { ApiOperations, CompanionResponseDto, ReferenceResponseDto } from '../../../core/api/generated-contracts';
import { CompanionsApiService } from '../../../core/service/companions-api.service';
import { ReferenceService } from '../../../core/service/reference.service';
import { SessionService } from '../../../core/service/session.service';
import { clearOnSessionChange } from '../../../core/util/session-scope';

const initial = { loading: false, error: '', detail: null as CompanionResponseDto | null, detailLoading: false, detailError: '', citiesLoading: false, citiesError: '' };
export const ParentCompanionsStore = signalStore(
  withState(initial), withEntities<CompanionResponseDto>(), withEntities({ entity: type<ReferenceResponseDto>(), collection: 'city' }),
  withMethods((store, service = inject(CompanionsApiService), references = inject(ReferenceService), session = inject(SessionService)) => {
    clearOnSessionChange(() => patchState(store, initial, removeAllEntities(), removeAllEntities({ collection: 'city' })));
    return {
      load: rxMethod<ApiOperations['GET /personnel-companions/all']['query']>(pipe(switchMap(query => {
        patchState(store, { loading: true, error: '' }, removeAllEntities());
        return service.all(query).pipe(takeUntil(session.requestsCancelled$), tap(items => patchState(store, setAllEntities(items))), catchError((error: unknown) => { patchState(store, { error: mapApiError(error).message }); return EMPTY; }), finalize(() => patchState(store, { loading: false })));
      }))),
      loadDetail: rxMethod<string | null>(pipe(switchMap(id => {
        patchState(store, { detail: null, detailLoading: !!id, detailError: '' }); if (!id) return EMPTY;
        return service.get(id).pipe(takeUntil(session.requestsCancelled$), tap(detail => patchState(store, { detail })), catchError((error: unknown) => { patchState(store, { detailError: mapApiError(error).message }); return EMPTY; }), finalize(() => patchState(store, { detailLoading: false })));
      }))),
      loadCities: rxMethod<void>(pipe(switchMap(() => {
        if (!session.hasPermission('cities.read')) return EMPTY;
        patchState(store, { citiesLoading: true, citiesError: '' });
        return references.all('cities', { status: true }).pipe(takeUntil(session.requestsCancelled$), tap(items => patchState(store, setAllEntities(items, { collection: 'city' }))), catchError((error: unknown) => { patchState(store, { citiesError: mapApiError(error).message }); return EMPTY; }), finalize(() => patchState(store, { citiesLoading: false })));
      }))),
    };
  }),
);
