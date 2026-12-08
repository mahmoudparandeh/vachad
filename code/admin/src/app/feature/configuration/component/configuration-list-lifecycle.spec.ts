import { ErrorHandler, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { ApiError } from '../../../core/api/api-error';
import { SessionService } from '../../../core/service/session.service';
import { buildManagedRole } from '../../../core/testing/access-control.factory';
import { buildReference } from '../../../core/testing/reference.factory';
import { RoleStatus } from '../model/role.enum';
import { ReferenceView } from '../model/reference.model';
import { RoleView } from '../model/role.model';
import { CityService } from '../service/city';
import { FieldService } from '../service/field';
import { PostService } from '../service/post';
import { RoleService } from '../service/role';
import { UnitService } from '../service/unit';
import { CityList } from './city/city-list/city-list';
import { FieldList } from './field/field-list/field-list';
import { PostList } from './post/post-list/post-list';
import { RoleList } from './role/role-list/role-list';
import { UnitList } from './unit/unit-list/unit-list';

const buildRow = (): ReferenceView & RoleView => ({ ...buildReference(), ...buildManagedRole(), status: RoleStatus.Active, parent: null, permissions: [], description: '' });
interface ListController { delete(row: ReferenceView & RoleView): void; deleteLoading(): boolean }
const cases: [string, Type<ListController>, Type<unknown>][] = [
  ['city', CityList, CityService], ['unit', UnitList, UnitService], ['post', PostList, PostService],
  ['field', FieldList, FieldService], ['role', RoleList, RoleService],
];
describe.each(cases)('%s original table deletion', (_name, Component, Service) => {
  let response: Subject<unknown>;
  let cancelled: Subject<void>;
  let remove: ReturnType<typeof vi.fn>;
  let report: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    response = new Subject(); cancelled = new Subject();
    remove = vi.fn(() => response); report = vi.fn();
    TestBed.configureTestingModule({ providers: [
      { provide: Service, useValue: { delete: remove } },
      { provide: ErrorHandler, useValue: { handleError: report } },
      { provide: SessionService, useValue: { requestsCancelled$: cancelled, contextChanged$: new Subject<void>() } },
    ] });
    TestBed.overrideComponent(Component, { set: { template: '', imports: [] } });
  });
  it('prevents duplicate deletion and reports failure while allowing retry', () => {
    const component = TestBed.createComponent(Component).componentInstance;
    const row = buildRow();
    component.delete(row); component.delete(row);
    expect(remove).toHaveBeenCalledExactlyOnceWith(row.id);
    response.error(new ApiError('خطای آزمایشی', 409, 'TEST'));
    expect(report).toHaveBeenCalledOnce();
    expect(component.deleteLoading()).toBe(false);
  });
  it('reports synchronous service errors and releases the delete busy state', () => {
    const component = TestBed.createComponent(Component).componentInstance;
    remove.mockImplementationOnce(() => { throw new Error('invalid fixture id'); });

    component.delete(buildRow());

    expect(report).toHaveBeenCalledOnce();
    expect(component.deleteLoading()).toBe(false);
  });
  it('cancels an outstanding delete on session invalidation and component destruction', () => {
    const fixture = TestBed.createComponent(Component);
    fixture.componentInstance.delete(buildRow());
    expect(response.observed).toBe(true);
    cancelled.next();
    expect(response.observed).toBe(false);
    expect(fixture.componentInstance.deleteLoading()).toBe(false);
    fixture.componentInstance.delete(buildRow());
    fixture.destroy();
    expect(response.observed).toBe(false);
  });
});
