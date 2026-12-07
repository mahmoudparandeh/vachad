import { inject } from '@angular/core';
import { patchState, signalStore, type, withMethods, withState } from '@ngrx/signals';
import { removeAllEntities, setAllEntities, withEntities } from '@ngrx/signals/entities';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, finalize, forkJoin, of, pipe, switchMap, takeUntil, tap } from 'rxjs';
import { mapApiError } from '../../../core/api/api-error';
import type { CompanyResponseDto, ReferenceResponseDto } from '../../../core/api/generated-contracts';
import { CompaniesApiService } from '../../../core/service/companies-api.service';
import { ReferenceService } from '../../../core/service/reference.service';
import { SessionService } from '../../../core/service/session.service';
import { clearOnSessionChange } from '../../../core/util/session-scope';

export const PersonnelOptionsStore = signalStore(
  withState({ loading: false, error: '' }),
  withEntities({ entity: type<CompanyResponseDto>(), collection: 'company' }),
  withEntities({ entity: type<ReferenceResponseDto>(), collection: 'city' }),
  withEntities({ entity: type<ReferenceResponseDto>(), collection: 'unit' }),
  withEntities({ entity: type<ReferenceResponseDto>(), collection: 'position' }),
  withEntities({ entity: type<ReferenceResponseDto>(), collection: 'field' }),
  withMethods((store, companies = inject(CompaniesApiService), references = inject(ReferenceService), session = inject(SessionService)) => {
    const clear = () => patchState(store, { loading: false, error: '' }, removeAllEntities({ collection: 'company' }), removeAllEntities({ collection: 'city' }), removeAllEntities({ collection: 'unit' }), removeAllEntities({ collection: 'position' }), removeAllEntities({ collection: 'field' }));
    clearOnSessionChange(clear);
    return { clear, load: rxMethod<void>(pipe(switchMap(() => {
      clear(); patchState(store, { loading: true });
      return forkJoin({
        companies: session.hasPermission('companies.read') ? companies.all() : of([]),
        cities: session.hasPermission('cities.read') ? references.all('cities', { status: true }) : of([]),
        units: session.hasPermission('units.read') ? references.all('units', { status: true }) : of([]),
        positions: session.hasPermission('positions.read') ? references.all('positions', { status: true }) : of([]),
        fields: session.hasPermission('fields.read') ? references.all('fields', { status: true }) : of([]),
      }).pipe(takeUntil(session.requestsCancelled$),
        tap(items => patchState(store, setAllEntities(items.companies, { collection: 'company' }), setAllEntities(items.cities, { collection: 'city' }), setAllEntities(items.units, { collection: 'unit' }), setAllEntities(items.positions, { collection: 'position' }), setAllEntities(items.fields, { collection: 'field' }))),
        catchError((error: unknown) => { patchState(store, { error: mapApiError(error).message }); return EMPTY; }),
        finalize(() => patchState(store, { loading: false })),
      );
    }))) };
  }),
);
