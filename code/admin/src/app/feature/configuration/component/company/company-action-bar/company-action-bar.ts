import {
  Component,
  inject,
  input,
  model,
  OnChanges,
  output,
  signal,
  SimpleChanges,
} from '@angular/core';
import { NzBadgeComponent } from 'ng-zorro-antd/badge';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { FilterComponent } from '../../../../../pattern/filter/components/filter-container/filter.component';
import { FilterResult } from '../../../../../pattern/filter/models/filter-result.interface';
import { Option } from '../../../../../pattern/filter/models/filter.interface';
import { FilterService } from '../../../../../pattern/filter/services/filter.service';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { SearchInputComponent } from '../../../../../ui/search-input/search-input';
import { CompanyStatus } from '../../../model/company.enum';
import { CompanyDto, CompanyRequest } from '../../../model/company.model';
import { buildFilterConfig } from './company-filter-config';

@Component({
  imports: [
    SearchInputComponent,
    IconComponent,
    NzButtonComponent,
    NzBadgeComponent,
    FilterComponent,
    NzTooltipModule,
  ],
  selector: 'app-company-action-bar',
  templateUrl: './company-action-bar.html',
})
export class CompanyActionBar implements OnChanges {
  newDrawerOpen = model<boolean>();
  selectedCompanies = input<CompanyDto[]>();
  employerOptions = input<Option[]>([]);
  employerOptionsLoading = input(false);
  clearAllSelected = output();
  onNewCompany = output();
  showFilter = signal(false);
  filterConfigs = buildFilterConfig();
  filterChanged = output<Partial<CompanyRequest>>();
  readonly importExportRequested = output<MouseEvent>();
  readonly importExportDisabled = input(false);

  protected readonly filterService = inject(FilterService);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['employerOptions'] || changes['employerOptionsLoading']) {
      this.updateEmployerFilterConfig();
    }
  }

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
      phoneNumber: ($event.find((q) => q.query === 'phoneNumber')?.value as string) || undefined,
      parentId: this.readIdFilter($event.find((q) => q.query === 'parentId')?.value),
      status: ($event.find((q) => q.query === 'status')?.value as CompanyStatus) || undefined,
      representatives:
        ($event.find((q) => q.query === 'representatives')?.value as number[]) || undefined,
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
      phoneNumber: undefined,
      parentId: undefined,
      status: undefined,
      representatives: undefined,
    });
  }

  private updateEmployerFilterConfig(): void {
    this.filterConfigs = this.filterConfigs.map((config) =>
      config.query === 'parentId'
        ? {
            ...config,
            options: this.employerOptions(),
            selectConfig: {
              ...(config.selectConfig ?? { mode: 'multiple' }),
              loading: this.employerOptionsLoading(),
            },
          }
        : config,
    );
  }

  private readIdFilter(value: unknown): Array<string | number> | undefined {
    const values = Array.isArray(value) ? value : [value];
    const ids = values.filter(
      (item): item is string | number => (typeof item === 'number' && Number.isInteger(item) && item > 0) || (typeof item === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item)),
    );
    return ids.length > 0 ? [...new Set(ids)] : undefined;
  }
}
