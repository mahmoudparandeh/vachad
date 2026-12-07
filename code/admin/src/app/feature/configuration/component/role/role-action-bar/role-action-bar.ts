import { Component, inject, input, model, output, signal } from '@angular/core';
import { NzBadgeComponent } from 'ng-zorro-antd/badge';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { FilterComponent } from '../../../../../pattern/filter/components/filter-container/filter.component';
import { FilterResult } from '../../../../../pattern/filter/models/filter-result.interface';
import { FilterService } from '../../../../../pattern/filter/services/filter.service';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { SearchInputComponent } from '../../../../../ui/search-input/search-input';
import { RoleStatus } from '../../../model/role.enum';
import { RoleDto, RoleRequest } from '../../../model/role.model';
import { buildFilterConfig } from './role-filter-config';

@Component({
  imports: [
    SearchInputComponent,
    NzBadgeComponent,
    IconComponent,
    FilterComponent,
    NzButtonComponent,
  ],
  selector: 'app-role-action-bar',
  templateUrl: './role-action-bar.html',
})
export class RoleActionBar {
  newDrawerOpen = model<boolean>();
  selectedRoles = input<RoleDto[]>();
  clearAllSelected = output();
  onNewRole = output();
  readonly importExportRequested = output();
  readonly importExportDisabled = input(false);
  filterChanged = output<Partial<RoleRequest>>();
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
      status: ($event.find((q) => q.query === 'status')?.value as RoleStatus) || undefined,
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
