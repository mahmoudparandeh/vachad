import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, output } from '@angular/core';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzIconDirective } from 'ng-zorro-antd/icon';
import { NzTagComponent } from 'ng-zorro-antd/tag';
import { IsArrayPipe } from '../../../../core/pipe/is-array.pipe';
import { ConfigStore } from '../../../../core/store/config.store';
import { generateDateTextFilter, getKeyByValue } from '../../../../core/util/general-methods';
import { FilterRemove } from '../../models/filter-remove.interface';
import { FilterType } from '../../models/filter-type.enum';
import { FilterService } from '../../services/filter.service';

@Component({
  selector: 'app-show-selected-filters',
  imports: [IsArrayPipe, NzButtonComponent, NzIconDirective, NzTagComponent, DecimalPipe, DatePipe],
  templateUrl: './show-selected-filters.component.html',
})
export class ShowSelectedFiltersComponent {
  removeFilter = output<FilterRemove>();
  clearFilters = output<void>();
  protected readonly FilterType = FilterType;
  protected readonly getKeyByValue = getKeyByValue;
  protected readonly generateDateTextFilter = generateDateTextFilter;
  protected readonly filterService = inject(FilterService);
  private readonly generalStore = inject(ConfigStore);
  isMobile = this.generalStore.isMobile;
}
