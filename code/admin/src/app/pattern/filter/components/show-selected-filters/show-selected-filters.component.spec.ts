import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ClearOutline } from '@ant-design/icons-angular/icons';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { ConfigStore } from '../../../../core/store/config.store';
import { FilterResult } from '../../models/filter-result.interface';
import { FilterType } from '../../models/filter-type.enum';
import { FilterService } from '../../services/filter.service';
import { ShowSelectedFiltersComponent } from './show-selected-filters.component';

describe('ShowSelectedFiltersComponent', () => {
  let fixture: ComponentFixture<ShowSelectedFiltersComponent>;
  const filterResults = signal<FilterResult[]>([]);

  beforeEach(async () => {
    filterResults.set([]);
    await TestBed.configureTestingModule({
      imports: [ShowSelectedFiltersComponent],
      providers: [
        provideNzIcons([ClearOutline]),
        { provide: FilterService, useValue: { filterResults } },
        { provide: ConfigStore, useValue: { isMobile: () => false } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ShowSelectedFiltersComponent);
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should display a false switch value as an active selected filter', async () => {
    filterResults.set([
      {
        label: 'Enabled',
        query: 'enabled',
        type: FilterType.Switch,
        value: false,
        options: [],
        otherQueries: [],
      },
    ]);

    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Enabled');
    expect(fixture.nativeElement.querySelector('nz-tag')).not.toBeNull();
  });
});
