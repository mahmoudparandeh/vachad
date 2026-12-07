import { SessionService } from '../../../../../core/service/session.service';
import { mapApiError } from '../../../../../core/api/api-error';
import {
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { NzBadgeComponent } from 'ng-zorro-antd/badge';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { ConfigStore } from '../../../../../core/store/config.store';
import { FilterComponent } from '../../../../../pattern/filter/components/filter-container/filter.component';
import { FilterResult } from '../../../../../pattern/filter/models/filter-result.interface';
import { FilterType } from '../../../../../pattern/filter/models/filter-type.enum';
import { FilterService } from '../../../../../pattern/filter/services/filter.service';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { SearchInputComponent } from '../../../../../ui/search-input/search-input';
import { UserDto, UserRequest } from '../../../model/user.model';
import { RoleOptionsStore } from '../../../store/role-options.store';
import { buildFilterConfig } from './admin-filter-config';

@Component({
  providers: [RoleOptionsStore],
  imports: [
    SearchInputComponent,
    NzBadgeComponent,
    NzButtonComponent,
    NzTooltipModule,
    FilterComponent,
    IconComponent,
  ],
  selector: 'app-admin-action-bar',
  templateUrl: './admin-action-bar.html',
})
export class AdminActionBar {
  protected readonly session = inject(SessionService);
  protected can(permission: string): boolean { return this.session.hasPermission(permission); }
  newDrawerOpen = model<boolean>();
  selectedUsers = input<UserDto[]>();
  clearAllSelected = output();
  filterChanged = output<Partial<UserRequest>>();
  onNewUser = output();
  readonly importExportRequested = output<MouseEvent>();
  readonly importExportDisabled = input(false);
  showFilter = signal(false);
  readonly filterConfigs = signal(buildFilterConfig());

  protected readonly filterService = inject(FilterService);
  private readonly configStore = inject(ConfigStore);
  private readonly roleCatalog = inject(RoleOptionsStore);
  private readonly roles = this.roleCatalog.entities;
  private readonly roleOptions = computed(() =>
    this.roles()?.map((role) => ({ label: role.name, value: role.id })),
  );

  constructor() {
    this.roleCatalog.load(1);
    effect(() => {
      const page = this.roleCatalog.page();
      if (page > 0 && page < this.roleCatalog.totalPages() && !this.roleCatalog.loading()) untracked(() => this.roleCatalog.load(page + 1));
    });
    effect(() => {
      const options = this.roleOptions();

      untracked(() =>
        this.filterConfigs.update((configs) =>
          configs.map((config) =>
            config.query === 'roles'
              ? {
                  ...config,
                  options,
                  selectConfig: { ...config.selectConfig, mode: 'default' },
                }
              : config,
          ),
        ),
      );
    });
  }

  onSearch(term: string): void {
    this.filterChanged.emit({ search: term || undefined });
  }

  showFilterContainer(): void {
    this.showFilter.set(true);
  }

  filterApplied(event: FilterResult[]): void {
    this.filterService.setFilters(event);
    this.filterService.calculateFilterCount();
    const valueFor = (query: string): unknown => event.find((item) => item.query === query)?.value;
    const selectedRoles = valueFor('roles');
    const selectedAdmin = valueFor('isAdmin');
    const roleIds = Array.isArray(selectedRoles)
      ? selectedRoles.filter((value): value is string | number => typeof value === 'string' || typeof value === 'number')
      : typeof selectedRoles === 'string' || typeof selectedRoles === 'number'
        ? [selectedRoles]
        : [];

    this.filterChanged.emit({
      isAdmin: typeof selectedAdmin === 'boolean' ? selectedAdmin : undefined,
      roleIds: roleIds.length > 0 ? roleIds : undefined,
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
    this.filterChanged.emit({
      isAdmin: undefined,
      roleIds: undefined,
    });
  }
}
