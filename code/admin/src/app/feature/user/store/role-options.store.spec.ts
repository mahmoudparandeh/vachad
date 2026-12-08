import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccessControlService } from '../../../core/access-control/access-control.service';
import { ApiError } from '../../../core/api/api-error';
import type { RoleListResponseDto } from '../../../core/api/generated-contracts';
import { SessionService } from '../../../core/service/session.service';
import { buildManagedRole, buildRolePage } from '../../../core/testing/access-control.factory';
import { RoleOptionsStore } from './role-options.store';

describe('form role options', () => {
  const list = vi.fn<AccessControlService['list']>();
  const hasPermission = vi.fn(() => true);
  let changed: Subject<void>; let cancelled: Subject<void>;
  let store: InstanceType<typeof RoleOptionsStore>;
  beforeEach(() => {
    list.mockReset().mockReturnValue(of(buildRolePage())); hasPermission.mockReset().mockReturnValue(true);
    changed = new Subject<void>(); cancelled = new Subject<void>();
    TestBed.configureTestingModule({ providers: [RoleOptionsStore,
      { provide: AccessControlService, useValue: { list } },
      { provide: SessionService, useValue: { hasPermission, contextChanged$: changed, requestsCancelled$: cancelled } },
    ] });
    store = TestBed.inject(RoleOptionsStore);
  });
  it('replaces the first page, appends later pages and preserves UUIDs', () => {
    const next = buildManagedRole({ id: '01900000-0000-4000-8000-000000000999' });
    list.mockReturnValueOnce(of(buildRolePage())).mockReturnValueOnce(of({ ...buildRolePage([next]), meta: { page: 2, limit: 100, total: 2, totalPages: 2 } }));
    store.load(1); store.load(2);
    expect(list).toHaveBeenLastCalledWith({ page: 2, limit: 100 });
    expect(store.entities()).toEqual([buildManagedRole(), next]); expect(store.page()).toBe(2);
    cancelled.next(); changed.next(); expect(store.entities()).toEqual([]); expect(store.page()).toBe(0);
  });
  it('does not request without role-read permission', () => {
    hasPermission.mockReturnValue(false); store.load(1);
    expect(list).not.toHaveBeenCalled(); expect(store.loading()).toBe(false);
  });
  it('ends loading on failure and can retry after the error', () => {
    const response = new Subject<RoleListResponseDto>(); list.mockReturnValueOnce(response);
    store.load(1); expect(store.loading()).toBe(true);
    response.error(new ApiError('خطای آزمایشی', 503, 'TEST'));
    expect(store.error()).toBe('خطای آزمایشی'); expect(store.loading()).toBe(false);
    store.load(1); expect(store.error()).toBe(''); expect(store.entities()).toEqual([buildManagedRole()]);
  });
  it('recovers from a synchronous service error and can retry', () => {
    list.mockImplementationOnce(() => { throw new Error('خطای هم‌زمان'); });

    store.load(1);

    expect(store.error()).toBeTruthy();
    expect(store.loading()).toBe(false);
    store.load(1);
    expect(store.error()).toBe('');
    expect(store.entities()).toEqual([buildManagedRole()]);
  });
});
