import { SessionService } from '../../../../../core/service/session.service';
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
import type { ApiOperations } from '../../../../../core/api/generated-contracts';
import { PersonnelView, PersonnelRequest } from '../../../model/personnel.model';

type PersonnelReviewStatus = NonNullable<ApiOperations['GET /personnel']['query']['status']>;

function isReviewStatus(value: unknown): value is PersonnelReviewStatus {
  return value === 'UNDER_REVIEW' || value === 'APPROVED' || value === 'REJECTED';
}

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
  readonly selectedPersonnel = input<PersonnelView[]>([]);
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
        { label: 'در حال بررسی', value: 'UNDER_REVIEW' },
        { label: 'تأیید شده', value: 'APPROVED' },
        { label: 'رد شده', value: 'REJECTED' },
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
    const orgStatus = valueFor('orgStatus');
    const personnelCode = valueFor('personnelCode');
    this.filterChanged.emit({
      status: isReviewStatus(status) ? status : undefined,
      orgStatus: isReviewStatus(orgStatus) ? orgStatus : undefined,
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
