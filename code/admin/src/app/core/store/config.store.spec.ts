import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccessControlService } from '../access-control/access-control.service';
import { ApiError } from '../api/api-error';
import type { RoleResponseDto } from '../api/generated-contracts';
import { DeviceService } from '../service/device.service';
import { SessionService } from '../service/session.service';
import { buildManagedRole } from '../testing/access-control.factory';
import { ConfigStore } from './config.store';

describe('global configuration state', () => {
  const all = vi.fn<AccessControlService['all']>();
  let changed: Subject<void>; let cancelled: Subject<void>;
  let store: InstanceType<typeof ConfigStore>;
  beforeEach(() => {
    all.mockReset().mockReturnValue(of([buildManagedRole()]));
    changed = new Subject<void>(); cancelled = new Subject<void>();
    TestBed.configureTestingModule({ providers: [
      { provide: AccessControlService, useValue: { all } },
      { provide: DeviceService, useValue: { isMobile: () => of(false), isTablet: () => of(true) } },
      { provide: SessionService, useValue: { contextChanged$: changed, requestsCancelled$: cancelled } },
    ] });
    store = TestBed.inject(ConfigStore);
  });
  it('exposes device state and role loading without inventing legacy role categories', () => {
    const response = new Subject<RoleResponseDto[]>(); all.mockReturnValue(response);
    store.getRoles(); expect(store.rolesLoading()).toBe(true);
    response.next([buildManagedRole()]); response.complete();
    expect(store.roles()).toEqual([buildManagedRole()]); expect(store.rolesLoading()).toBe(false);
    expect(store.adminRoles()).toEqual([]); expect(store.siteRoles()).toEqual([]);
    expect(store.isMobile()).toBe(false); expect(store.isTablet()).toBe(true);
  });
  it('exposes safe errors, permits retry and clears data on context change', () => {
    const response = new Subject<RoleResponseDto[]>(); all.mockReturnValueOnce(response);
    store.getRoles(); response.error(new ApiError('خطای آزمایشی', 403, 'TEST'));
    expect(store.rolesError()).toBe('خطای آزمایشی'); expect(store.rolesLoading()).toBe(false);
    store.getRoles(); expect(store.rolesError()).toBe(''); expect(store.roles()).toEqual([buildManagedRole()]);
    cancelled.next(); changed.next(); expect(store.roles()).toBeUndefined(); expect(store.rolesError()).toBe('');
  });
});
