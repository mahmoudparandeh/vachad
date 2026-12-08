import { ErrorHandler, signal, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NzImageService } from 'ng-zorro-antd/image';
import { NzMessageService } from 'ng-zorro-antd/message';
import { Subject } from 'rxjs';
import { SessionService } from '../../../core/service/session.service';
import { ConfigStore } from '../../../core/store/config.store';
import { BearerPipe } from '../../../pattern/file-preview/bearer.pipe';
import { UserView } from '../model/user.model';
import { UserService } from '../service/user';
import { UserStore } from '../store/user.store';
import { AdminList } from './admin/admin-list/admin-list';
import { UserList } from './user/user-list/user-list';

interface ListController {
  readonly storeId: string;
  request: object;
  deleteLoading(): boolean;
  getData(): void;
  delete(row: UserView): void;
}

const cases: [string, Type<ListController>][] = [
  ['admin', AdminList],
  ['site user', UserList],
];

function buildUserView(): UserView {
  return {
    id: '01900000-0000-4000-8000-000000000102', person: undefined, avatarFileId: null,
    deleted: false, nationalId: '0012345679', companyId: null, name: 'کاربر', lastName: 'آزمایشی',
    fatherName: null, mobileNumber: '', avatar: null, status: null, createdAt: '', updatedAt: null,
    personnelCode: null, gender: null, birthdate: null, unitId: null, positionId: null, cityId: null,
    orgStatus: null, rejectReason: null, parentId: null, relationWithParent: null, whitedUntil: null,
    company: null, roles: [], relativesCount: 0, isAdmin: true, city: null, unit: null, position: null,
  };
}

describe.each(cases)('%s list lifecycle', (_name, Component) => {
  let response: Subject<void>;
  let cancelled: Subject<void>;
  let loading: ReturnType<typeof signal<boolean>>;
  let loadList: ReturnType<typeof vi.fn>;
  let remove: ReturnType<typeof vi.fn>;
  let report: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    response = new Subject<void>();
    cancelled = new Subject<void>();
    loading = signal(true);
    loadList = vi.fn();
    remove = vi.fn(() => response);
    report = vi.fn();
    const data = signal<UserView[]>([]);
    const meta = signal(undefined);
    const error = signal<string | null>(null);
    TestBed.configureTestingModule({ providers: [
      { provide: UserService, useValue: { delete: remove } },
      { provide: UserStore, useValue: {
        loadList,
        selectListData: () => data,
        selectListMeta: () => meta,
        selectListError: () => error,
        isListLoading: () => loading,
      } },
      { provide: ConfigStore, useValue: { adminRoles: signal([]), siteRoles: signal([]) } },
      { provide: SessionService, useValue: { requestsCancelled$: cancelled } },
      { provide: ErrorHandler, useValue: { handleError: report } },
      { provide: NzMessageService, useValue: { success: vi.fn() } },
      { provide: NzImageService, useValue: { preview: vi.fn() } },
      { provide: BearerPipe, useValue: { transform: vi.fn() } },
    ] });
    TestBed.overrideComponent(Component, { set: { template: '', imports: [], providers: [] } });
  });

  it('submits the latest table query even while an earlier request is loading', () => {
    const component = TestBed.createComponent(Component).componentInstance;
    loadList.mockClear();
    component.request = { ...component.request, search: 'latest query' };

    component.getData();

    expect(loadList).toHaveBeenCalledExactlyOnceWith({ storeId: component.storeId, params: component.request });
  });

  it('blocks duplicate deletes, reports failures and clears busy state for retry', () => {
    const component = TestBed.createComponent(Component).componentInstance;
    const row = buildUserView();
    component.delete(row);
    component.delete(row);

    expect(remove).toHaveBeenCalledExactlyOnceWith(row.id);
    response.error(new Error('fixture failure'));
    expect(report).toHaveBeenCalledOnce();
    expect(component.deleteLoading()).toBe(false);
  });

  it('reports synchronous adapter errors and clears the busy state', () => {
    const component = TestBed.createComponent(Component).componentInstance;
    remove.mockImplementationOnce(() => { throw new Error('invalid fixture id'); });

    component.delete(buildUserView());

    expect(report).toHaveBeenCalledOnce();
    expect(component.deleteLoading()).toBe(false);
  });

  it('cancels delete requests on session invalidation and component destruction', () => {
    const fixture = TestBed.createComponent(Component);
    fixture.componentInstance.delete(buildUserView());
    expect(response.observed).toBe(true);
    cancelled.next();
    expect(response.observed).toBe(false);
    expect(fixture.componentInstance.deleteLoading()).toBe(false);

    const nextFixture = TestBed.createComponent(Component);
    const nextResponse = new Subject<void>();
    remove.mockReturnValueOnce(nextResponse);
    nextFixture.componentInstance.delete(buildUserView());
    nextFixture.destroy();
    expect(nextResponse.observed).toBe(false);
  });
});
