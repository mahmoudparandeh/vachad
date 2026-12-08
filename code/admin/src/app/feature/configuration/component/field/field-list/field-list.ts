import {
  Component,
  computed,
  DestroyRef,
  ErrorHandler,
  inject,
  input,
  output,
  Signal,
  signal,
  SimpleChanges,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzTableModule, NzTableQueryParams } from 'ng-zorro-antd/table';
import { defer, finalize, takeUntil } from 'rxjs';
import { SessionService } from '../../../../../core/service/session.service';
import { Action } from '../../../../../core/model/action';
import { PaginationMeta } from '../../../../../core/model/pagination';
import { ConfigStore } from '../../../../../core/store/config.store';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { FieldActionEvent, FieldView, FieldRequest } from '../../../model/field.model';
import { FieldStatusColorPipe, FieldStatusPipe } from '../../../pipe/field-pipe';
import { FieldService } from '../../../service/field';
import { FieldStore } from '../../../store/field.store';

@Component({
  imports: [NzTableModule, FieldStatusPipe, FieldStatusColorPipe, NzButtonComponent, IconComponent],
  selector: 'app-field-list',
  templateUrl: './field-list.html',
})
export class FieldList {
  readonly filters = input<Partial<FieldRequest>>();

  readonly actionSelected = output<FieldActionEvent>();
  readonly selectionChange = output<FieldView[]>();

  storeId = 'configurationn-Field';
  pageIndex = 1;
  pageSize = 20;
  request: FieldRequest = {
    limit: 20,
    page: 1,
  };

  protected readonly configStore = inject(ConfigStore);
  private readonly FieldService = inject(FieldService);
  private readonly messageService = inject(NzMessageService);
  private readonly fieldStore = inject(FieldStore);
  private readonly session = inject(SessionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly errors = inject(ErrorHandler);
  data: Signal<FieldView[] | undefined> = this.fieldStore.selectListData(this.storeId);
  meta: Signal<PaginationMeta | undefined> = this.fieldStore.selectListMeta(this.storeId);
  loading: Signal<boolean | undefined> = this.fieldStore.isListLoading(this.storeId);
  readonly listError = this.fieldStore.selectListError(this.storeId);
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
    this.fieldStore.loadList({ storeId: this.storeId, params: this.request });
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

  delete(data: FieldView): void {
    if (this.deleteLoading()) return;
    this.deleteLoading.set(true);
    defer(() => this.FieldService.delete(data.id))
      .pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef), finalize(() => this.deleteLoading.set(false)))
      .subscribe({
        next: () => {
          this.messageService.success('واحد باموفقیت حذف شد');
          this.refreshList('delete');
        },
        error: (error: unknown) => this.errors.handleError(error),
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['filters']?.currentValue && changes['filters']?.previousValue) {
      this.handleFilters();
      this.getData();
    }
  }
}
