import { SessionService } from '../../../../../core/service/session.service';
import { mapApiError } from '../../../../../core/api/api-error';
import { Component, inject, input, output, signal } from '@angular/core';
import { NzBadgeComponent } from 'ng-zorro-antd/badge';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { FilterComponent } from '../../../../../pattern/filter/components/filter-container/filter.component';
import { FilterConfig } from '../../../../../pattern/filter/models/filter-config.interface';
import { FilterResult } from '../../../../../pattern/filter/models/filter-result.interface';
import { FilterType } from '../../../../../pattern/filter/models/filter-type.enum';
import { FilterService } from '../../../../../pattern/filter/services/filter.service';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { SearchInputComponent } from '../../../../../ui/search-input/search-input';
import { PersonnelStatus } from '../../../model/personnel.enum';
import { PersonnelDto, PersonnelRequest } from '../../../model/personnel.model';

@Component({
  selector: 'app-personnel-action-bar',
  imports: [
    SearchInputComponent,
    NzBadgeComponent,
    NzButtonComponent,
    NzTooltipModule,
    FilterComponent,
    IconComponent,
  ],
  templateUrl: './personnel-action-bar.html',
})
export class PersonnelActionBar {
  protected readonly session = inject(SessionService);
  protected can(permission: string): boolean { return this.session.hasPermission(permission); }
  readonly selectedPersonnel = input<PersonnelDto[]>([]);
  readonly clearAllSelected = output();
  readonly filterChanged = output<Partial<PersonnelRequest>>();
  readonly newPersonnel = output();
  readonly importExportRequested = output<MouseEvent>();
  readonly importExportDisabled = input(false);
  readonly showFilter = signal(false);
  protected readonly filterService = inject(FilterService);
  protected readonly filterConfigs = signal<FilterConfig[]>([
    {
      title: 'وضعیت',
      query: 'status',
      type: FilterType.Select,
      options: [
        { label: 'فعال', value: 'Active' },
        { label: 'غیرفعال', value: 'Inactive' },
      ],
      selectedOptions: [],
    },
    {
      title: 'کد پرسنلی',
      query: 'personnelCode',
      type: FilterType.Text,
      options: undefined,
      selectedOptions: undefined,
    },
  ]);

  onSearch(term: string): void {
    this.filterChanged.emit({ search: term || undefined });
  }

  filterApplied(event: FilterResult[]): void {
    this.filterService.setFilters(event);
    this.filterService.calculateFilterCount();
    const valueFor = (query: string): unknown => {
      const value: unknown = event.find((item) => item.query === query)?.value;
      return Array.isArray(value) ? value[0] : value;
    };
    const status = valueFor('status');
    const personnelCode = valueFor('personnelCode');
    this.filterChanged.emit({
      status: status as PersonnelStatus,
      personnelCode:
        typeof personnelCode === 'string' ? personnelCode.trim() || undefined : undefined,
    });
  }

  clearFilters(): void {
    this.filterService.clearFilters();
    this.filterConfigs.update((configs) =>
      configs.map((config) => ({
        ...config,
        selectedOptions: config.type === FilterType.Text ? undefined : [],
      })),
    );
    this.filterChanged.emit({ status: undefined, personnelCode: undefined });
  }
}
