import { TestBed } from '@angular/core/testing';
import { FilterResult } from '../../../../../pattern/filter/models/filter-result.interface';
import { FilterType } from '../../../../../pattern/filter/models/filter-type.enum';
import { FilterService } from '../../../../../pattern/filter/services/filter.service';
import { PersonnelRequest } from '../../../model/personnel.model';
import { PersonnelActionBar } from './personnel-action-bar';

describe('PersonnelActionBar review status filters', () => {
  it('emits independent generated personnel and organizational statuses', () => {
    const filterService = { setFilters: vi.fn(), calculateFilterCount: vi.fn() };
    TestBed.configureTestingModule({
      providers: [{ provide: FilterService, useValue: filterService }],
    });
    TestBed.overrideComponent(PersonnelActionBar, { set: { template: '', imports: [] } });

    const component = TestBed.createComponent(PersonnelActionBar).componentInstance;
    const emitted: Partial<PersonnelRequest>[] = [];
    component.filterChanged.subscribe((request) => emitted.push(request));
    const selected: FilterResult[] = [
      { query: 'status', value: ['APPROVED'], type: FilterType.Select, otherQueries: [] },
      { query: 'orgStatus', value: ['REJECTED'], type: FilterType.Select, otherQueries: [] },
    ];

    component.filterApplied(selected);

    expect(emitted).toEqual([{ status: 'APPROVED', orgStatus: 'REJECTED', personnelCode: undefined }]);
  });

  it.each(['UNDER_REVIEW', 'APPROVED', 'REJECTED'] as const)(
    'preserves the generated review status %s',
    (status) => {
      const filterService = { setFilters: vi.fn(), calculateFilterCount: vi.fn() };
      TestBed.configureTestingModule({ providers: [{ provide: FilterService, useValue: filterService }] });
      TestBed.overrideComponent(PersonnelActionBar, { set: { template: '', imports: [] } });

      const component = TestBed.createComponent(PersonnelActionBar).componentInstance;
      const emitted: Partial<PersonnelRequest>[] = [];
      component.filterChanged.subscribe((request) => emitted.push(request));
      component.filterApplied([{ query: 'status', value: [status], type: FilterType.Select, otherQueries: [] }]);

      expect(emitted[0]?.status).toBe(status);
    },
  );
});
