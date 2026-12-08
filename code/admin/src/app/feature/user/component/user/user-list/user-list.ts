import { AsyncPipe } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  ErrorHandler,
  effect,
  inject,
  input,
  OnChanges,
  output,
  Signal,
  signal,
  SimpleChanges,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzImageModule, NzImageService } from 'ng-zorro-antd/image';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzTableModule, NzTableQueryParams } from 'ng-zorro-antd/table';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { defer, finalize, take, takeUntil } from 'rxjs';
import { environment } from '../../../../../../environments/environment';
import { Action } from '../../../../../core/model/action';
import { PaginationMeta } from '../../../../../core/model/pagination';
import { BearerPipe } from '../../../../../pattern/file-preview/bearer.pipe';
import { ConfigStore } from '../../../../../core/store/config.store';
import { SessionService } from '../../../../../core/service/session.service';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { UserActionEvent, UserView, UserRequest } from '../../../model/user.model';
import { UserStatusColorPipe, UserStatusPipe } from '../../../pipe/user-pipes';
import { UserService } from '../../../service/user';
import { UserStore } from '../../../store/user.store';

@Component({
  imports: [
    NzTableModule,
    NzButtonComponent,
    NzAvatarModule,
    NzImageModule,
    NzTooltipModule,
    IconComponent,
    UserStatusPipe,
    UserStatusColorPipe,
    BearerPipe,
    AsyncPipe,
  ],
  providers: [BearerPipe],
  selector: 'app-user-list',
  templateUrl: './user-list.html',
})
export class UserList implements OnChanges {
  readonly filters = input<Partial<UserRequest>>();

  readonly actionSelected = output<UserActionEvent>();
  readonly selectionChange = output<UserView[]>();

  storeId = 'user-list';
  pageIndex = 1;
  pageSize = 20;
  request: UserRequest = {
    limit: 20,
    page: 1,
  };

  protected readonly adminDownloadUrl = environment.adminDownloadUrl;
  protected readonly configStore = inject(ConfigStore);
  private readonly userService = inject(UserService);
  private readonly session = inject(SessionService);
  private readonly errors = inject(ErrorHandler);
  private readonly messageService = inject(NzMessageService);
  private readonly imageService = inject(NzImageService);
  private readonly bearerPipe = inject(BearerPipe);
  private readonly destroyRef = inject(DestroyRef);
  private readonly userStore = inject(UserStore);

  protected readonly unavailableAvatarUrls = signal<ReadonlySet<string>>(new Set());
  data: Signal<UserView[] | undefined> = this.userStore.selectListData(this.storeId);
  meta: Signal<PaginationMeta | undefined> = this.userStore.selectListMeta(this.storeId);
  loading: Signal<boolean | undefined> = this.userStore.isListLoading(this.storeId);
  readonly listError = this.userStore.selectListError(this.storeId);
  siteRoles = computed(() => this.configStore.siteRoles());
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

  constructor() {
    this.effectSiteRoles();
  }

  effectSiteRoles(): void {
    effect(() => {
      if (this.siteRoles()) {
        untracked(() => {
          this.request = {
            page: 1,
            limit: 20,
            roleIds: this.siteRoles()?.map((r) => r.id),
          };
          this.getData();
        });
      }
    });
  }

  queryParamsChanged($event: NzTableQueryParams): void {
    if (!this.siteRoles()) {
      return;
    }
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
    if (this.filters()?.roleIds?.length === 0 || this.filters()?.roleIds === undefined) {
      this.request.roleIds = this.siteRoles()?.map((r) => r.id);
    }
  }

  getData(): void {
    this.userStore.loadList({ storeId: this.storeId, params: this.request });
  }

  clearAllSelected(): void {
    this.selectedIds.set(new Set());
    this.selectionChange.emit([]);
  }

  protected previewAvatar(src: string, name: string): void {
    this.bearerPipe
      .transform(src)
      .pipe(take(1), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (authorizedSrc) => {
          if (authorizedSrc && !this.unavailableAvatarUrls().has(src)) {
            this.imageService.preview([{ src: authorizedSrc, alt: `تصویر پروفایل ${name}` }]);
          }
        },
      });
  }

  protected isAvatarUnavailable(src: string): boolean {
    return this.unavailableAvatarUrls().has(src);
  }

  protected markAvatarUnavailable(src: string): void {
    this.unavailableAvatarUrls.update((urls) => new Set(urls).add(src));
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

  delete(data: UserView): void {
    if (this.deleteLoading()) return;
    this.deleteLoading.set(true);
    defer(() => this.userService.delete(data.id))
      .pipe(
        takeUntil(this.session.requestsCancelled$),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.deleteLoading.set(false)),
      )
      .subscribe({
        next: () => {
          this.messageService.success('کاربر باموفقیت حذف شد');
          this.refreshList('delete');
        },
        error: (error: unknown) => this.errors.handleError(error),
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['filters']?.currentValue && changes['filters']?.previousValue) {
      this.pageIndex = 1;
      this.handleFilters();
      this.request.page = 1;
      this.getData();
    }
  }
}
