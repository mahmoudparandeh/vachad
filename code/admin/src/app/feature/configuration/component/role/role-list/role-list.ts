import {
  Component,
  computed,
  inject,
  input,
  OnChanges,
  output,
  Signal,
  signal,
  SimpleChanges,
} from '@angular/core';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzTableModule, NzTableQueryParams } from 'ng-zorro-antd/table';
import { finalize } from 'rxjs';
import { SessionService } from '../../../../../core/service/session.service';
import { Action } from '../../../../../core/model/action';
import { PaginationMeta } from '../../../../../core/model/pagination';
import { ConfigStore } from '../../../../../core/store/config.store';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { RoleActionEvent, RoleDto, RoleRequest } from '../../../model/role.model';
import { RoleStatusColorPipe, RoleStatusPipe } from '../../../pipe/role-pipes';
import { RoleService } from '../../../service/role';
import { RoleStore } from '../../../store/role.store';

@Component({
  imports: [NzTableModule, RoleStatusPipe, RoleStatusColorPipe, NzButtonComponent, IconComponent],
  selector: 'app-role-list',
  templateUrl: './role-list.html',
})
export class RoleList implements OnChanges {
  readonly filters = input<Partial<RoleRequest>>();

  readonly actionSelected = output<RoleActionEvent>();
  readonly selectionChange = output<RoleDto[]>();

  storeId = 'configurationn-unit';
  pageIndex = 1;
  pageSize = 20;
  request: RoleRequest = {
    limit: 20,
    page: 1,
  };

  protected readonly configStore = inject(ConfigStore);
  protected readonly session = inject(SessionService);
  private readonly roleService = inject(RoleService);
  private readonly messageService = inject(NzMessageService);
  private readonly roleStore = inject(RoleStore);
  data: Signal<RoleDto[] | undefined> = this.roleStore.selectListData(this.storeId);
  meta: Signal<PaginationMeta | undefined> = this.roleStore.selectListMeta(this.storeId);
  loading: Signal<boolean | undefined> = this.roleStore.isListLoading(this.storeId);
  deleteLoading = signal(false);

  private readonly selectedIds = signal<ReadonlySet<string | number>>(new Set());

  protected readonly allChecked = computed(
    () => this.data()?.length! > 0 && this.data()?.every((c) => this.selectedIds().has(c.id)),
  );

  protected readonly indeterminate = computed(
    () => this.selectedIds().size > 0 && !this.allChecked(),
  );

  protected readonly selectedCities = computed(() =>
    this.data()?.filter((c) => this.selectedIds().has(c.id)),
  );

  protected isSelected(id: string | number): boolean {
    return this.selectedIds().has(id);
  }

  protected onItemChecked(id: string | number, checked: boolean): void {
    this.selectedIds.update((prev) => {
      const next = new Set(prev);
      checked ? next.add(id) : next.delete(id);
      return next;
    });
    this.selectionChange.emit(this.selectedCities()!);
  }

  protected onAllChecked(checked: boolean): void {
    this.selectedIds.set(checked ? new Set(this.data()?.map((c) => c.id)) : new Set());
    this.selectionChange.emit(this.selectedCities()!);
  }

  queryParamsChanged($event: NzTableQueryParams): void {
    this.pageIndex = $event.pageIndex;
    this.pageSize = $event.pageSize;
    this.request.limit = $event.pageSize;
    this.request.page = $event.pageIndex;
    if (this.filters()) {
      this.handleFilters();
    }
    this.getData();
  }

  handleFilters(): void {
    this.request = {
      ...this.request,
      ...this.filters(),
    };
  }

  getData(): void {
    this.roleStore.loadList({ storeId: this.storeId, params: this.request });
  }

  clearAllSelected(): void {
    this.selectedIds.set(new Set());
    this.selectionChange.emit([]);
  }

  refreshList(action: Action): void {
    if (action === 'create') {
      this.request = {
        page: 1,
        limit: 20,
      };
      this.getData();
    } else {
      this.getData();
    }
  }

  delete(data: RoleDto): void {
    this.deleteLoading.set(true);
    this.roleService
      .delete(data.id)
      .pipe(finalize(() => this.deleteLoading.set(false)))
      .subscribe({
        next: () => {
          this.messageService.success('نقش باموفقیت حذف شد');
          this.configStore.getRoles();
          this.refreshList('delete');
        },
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['filters']?.currentValue && changes['filters']?.previousValue) {
      this.handleFilters();
      this.getData();
    }
  }
}
