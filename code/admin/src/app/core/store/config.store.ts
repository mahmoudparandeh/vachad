import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { RoleDto } from '../../feature/configuration/model/role.model';
import { AuthUser } from '../auth/model/auth';
import { DateInfo } from '../model/general';
import { DeviceService } from '../service/device.service';
import { GeneralService } from '../service/general';
import { clearOnSessionChange } from '../util/session-scope';

export interface ConfigState {
  isMobile: boolean | undefined;
  isTablet: boolean | undefined;
  currentDate: DateInfo | undefined;
  currentUser: AuthUser | undefined;
  roles: RoleDto[] | undefined;
  adminRoles: RoleDto[] | undefined;
  siteRoles: RoleDto[] | undefined;
}

const initialState: ConfigState = {
  isMobile: undefined,
  isTablet: undefined,
  currentDate: undefined,
  currentUser: undefined,
  roles: undefined,
  adminRoles: undefined,
  siteRoles: undefined,
};

export const ConfigStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods(
    (store, deviceService = inject(DeviceService), generalService = inject(GeneralService)) => {
      clearOnSessionChange(() => patchState(store, { currentUser: undefined, roles: undefined, adminRoles: undefined, siteRoles: undefined }));
      return ({
      initDevice() {
        deviceService.isMobile().subscribe((isMobile) => {
          patchState(store, (state: ConfigState) => ({
            ...state,
            isMobile,
          }));
        });
        deviceService.isTablet().subscribe((isTablet) => {
          patchState(store, (state: ConfigState) => ({
            ...state,
            isTablet,
          }));
        });
      },
      getCurrentDate() {
        generalService.getCurrentData().subscribe((currentDate) => {
          patchState(store, (state: ConfigState) => ({
            ...state,
            currentDate,
          }));
        });
      },
      getCurrentUser() {
        generalService.getCurrentUser().subscribe((currentUser) => {
          patchState(store, (state: ConfigState) => ({
            ...state,
            currentUser: currentUser.user,
          }));
        });
      },
      getRoles() {
        generalService.getAllRoles().subscribe((roles) => {
          const adminRoles = roles.filter((role) => role.adminPanelLoginAllowed);
          const siteRoles = roles.filter((role) => role.frontendLoginAllowed);
          patchState(store, (state: ConfigState) => ({
            ...state,
            adminRoles,
            siteRoles,
            roles,
          }));
        });
      },
      });
    },
  ),
);
