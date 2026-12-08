import { inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, finalize, pipe, switchMap, takeUntil, tap } from 'rxjs';
import { AccessControlService } from '../access-control/access-control.service';
import { mapApiError } from '../api/api-error';
import type { RoleResponseDto } from '../api/generated-contracts';
import type { DateInfo } from '../model/general';
import { DeviceService } from '../service/device.service';
import { SessionService } from '../service/session.service';
import { clearOnSessionChange } from '../util/session-scope';

const initial = { currentDate: undefined as DateInfo | undefined, roles: undefined as RoleResponseDto[] | undefined, adminRoles: undefined as RoleResponseDto[] | undefined, siteRoles: undefined as RoleResponseDto[] | undefined, rolesLoading: false, rolesError: '' };
export const ConfigStore = signalStore(
  { providedIn: 'root' }, withState(initial),
  withComputed(() => ({ isMobile: toSignal(inject(DeviceService).isMobile()), isTablet: toSignal(inject(DeviceService).isTablet()) })),
  withMethods((store, access = inject(AccessControlService), session = inject(SessionService)) => {
    clearOnSessionChange(() => patchState(store, initial));
    return {
      // Device observables are attached to the root injector when this store is created.
      initDevice() {},
      getRoles: rxMethod<void>(pipe(switchMap(() => {
        patchState(store, { rolesLoading: true, rolesError: '' });
        return access.all().pipe(takeUntil(session.requestsCancelled$),
          // These two legacy UI capabilities have no backend contract; preserve their empty catalogs.
          tap(roles => patchState(store, { roles, adminRoles: [], siteRoles: [] })),
          catchError((error: unknown) => { patchState(store, { rolesError: mapApiError(error).message }); return EMPTY; }),
          finalize(() => patchState(store, { rolesLoading: false })),
        );
      }))),
    };
  }),
);
