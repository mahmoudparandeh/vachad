import { Component, inject, input, model, output, signal } from '@angular/core';
import { NzBadgeComponent } from 'ng-zorro-antd/badge';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { FilterComponent } from '../../../../../pattern/filter/components/filter-container/filter.component';
import { FilterResult } from '../../../../../pattern/filter/models/filter-result.interface';
import { FilterService } from '../../../../../pattern/filter/services/filter.service';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { SearchInputComponent } from '../../../../../ui/search-input/search-input';
import { FieldStatus } from '../../../model/field.enum';
import { FieldDto, FieldRequest } from '../../../model/field.model';
import { buildFilterConfig } from './field-filter-config';

@Component({
  imports: [
    SearchInputComponent,
    NzBadgeComponent,
    IconComponent,
    FilterComponent,
    NzButtonComponent,
  ],
  selector: 'app-field-action-bar',
  templateUrl: './field-action-bar.html',
})
export class FieldActionBar {
  newDrawerOpen = model<boolean>();
  selectedFields = input<FieldDto[]>();
  clearAllSelected = output();
  filterChanged = output<Partial<FieldRequest>>();
  onNewField = output();
  readonly importExportRequested = output<MouseEvent>();
  readonly importExportDisabled = input(false);
  showFilter = signal(false);
  filterConfigs = buildFilterConfig();

  protected readonly filterService = inject(FilterService);

  onSearch(term: string): void {
    this.filterChanged.emit({ search: term || undefined });
  }

  showFilterContainer(): void {
    this.showFilter.update((value) => (value = true));
  }

  filterApplied($event: FilterResult[]): void {
    this.filterService.setFilters($event);
    this.filterService.calculateFilterCount();
    this.filterChanged.emit({
      status: ($event.find((q) => q.query === 'status')?.value as FieldStatus) || undefined,
    });
  }

  clearFilters(): void {
    this.filterService.clearFilters();
    this.filterService.filterResults().forEach((item: FilterResult) => {
      const index = this.filterConfigs.findIndex((f) => f.query === item.query);
      if (index !== -1) {
        this.filterConfigs[index].selectedOptions = item.value;
      }
    });
    // for creating new instance
    this.filterConfigs = JSON.parse(JSON.stringify(this.filterConfigs));
    this.filterChanged.emit({
      status: undefined,
    });
  }
}
