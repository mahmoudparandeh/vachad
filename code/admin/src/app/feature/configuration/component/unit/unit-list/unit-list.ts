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
import { Action } from '../../../../../core/model/action';
import { PaginationMeta } from '../../../../../core/model/pagination';
import { ConfigStore } from '../../../../../core/store/config.store';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { UnitActionEvent, UnitDto, UnitRequest } from '../../../model/unit.model';
import { UnitStatusColorPipe, UnitStatusPipe } from '../../../pipe/unit-pipes';
import { UnitService } from '../../../service/unit';
import { UnitStore } from '../../../store/unit.store';

@Component({
  imports: [NzTableModule, UnitStatusPipe, UnitStatusColorPipe, NzButtonComponent, IconComponent],
  selector: 'app-unit-list',
  templateUrl: './unit-list.html',
})
export class UnitList implements OnChanges {
  readonly filters = input<Partial<UnitRequest>>();

  readonly actionSelected = output<UnitActionEvent>();
  readonly selectionChange = output<UnitDto[]>();

  storeId = 'configurationn-unit';
  pageIndex = 1;
  pageSize = 20;
  request: UnitRequest = {
    limit: 20,
    page: 1,
  };

  protected readonly configStore = inject(ConfigStore);
  private readonly unitService = inject(UnitService);
  private readonly messageService = inject(NzMessageService);
  private readonly unitStore = inject(UnitStore);
  data: Signal<UnitDto[] | undefined> = this.unitStore.selectListData(this.storeId);
  meta: Signal<PaginationMeta | undefined> = this.unitStore.selectListMeta(this.storeId);
  loading: Signal<boolean | undefined> = this.unitStore.isListLoading(this.storeId);
  deleteLoading = signal(false);

  private readonly selectedIds = signal<ReadonlySet<string>>(new Set());

  protected readonly allChecked = computed(
    () => this.data()?.length! > 0 && this.data()?.every((c) => this.selectedIds().has(c.id)),
  );

  protected readonly indeterminate = computed(
    () => this.selectedIds().size > 0 && !this.allChecked(),
  );

  protected readonly selectedCities = computed(() =>
    this.data()?.filter((c) => this.selectedIds().has(c.id)),
  );

  protected isSelected(id: string): boolean {
    return this.selectedIds().has(id);
  }

  protected onItemChecked(id: string, checked: boolean): void {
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
    this.unitStore.loadList({ storeId: this.storeId, params: this.request });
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

  delete(data: UnitDto): void {
    this.deleteLoading.set(true);
    this.unitService
      .delete(data.id)
      .pipe(finalize(() => this.deleteLoading.set(false)))
      .subscribe({
        next: () => {
          this.messageService.success('واحد باموفقیت حذف شد');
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
