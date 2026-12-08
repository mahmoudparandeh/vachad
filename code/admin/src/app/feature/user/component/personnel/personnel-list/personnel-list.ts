import { SessionService } from '../../../../../core/service/session.service';
import { AsyncPipe } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  ErrorHandler,
  inject,
  input,
  OnChanges,
  output,
  Signal,
  signal,
  SimpleChanges,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzImageService } from 'ng-zorro-antd/image';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSpinComponent } from 'ng-zorro-antd/spin';
import { NzTableModule, NzTableQueryParams } from 'ng-zorro-antd/table';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { defer, finalize, take, takeUntil } from 'rxjs';
import { environment } from '../../../../../../environments/environment';
import { Action } from '../../../../../core/model/action';
import { PaginationMeta } from '../../../../../core/model/pagination';
import { BearerPipe } from '../../../../../pattern/file-preview/bearer.pipe';
import { ConfigStore } from '../../../../../core/store/config.store';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import {
  PERSONNEL_FIRST_PAGE,
  PERSONNEL_PAGE_SIZE,
  PersonnelActionEvent,
  PersonnelView,
  PersonnelRequest,
} from '../../../model/personnel.model';
import {
  RelatedPersonnelActionEvent,
  CompanionView,
  RelatedPersonnelRequest,
} from '../../../model/related-personnel.model';
import {
  OrgStatusColorPipe,
  OrgStatusPipe,
  PersonnelRelationPipe,
  PersonnelStatusColorPipe,
  PersonnelStatusPipe,
} from '../../../pipe/personnel-pipes';
import { PersonnelService } from '../../../service/personnel';
import { RelatedPersonnelService } from '../../../service/related-personnel';
import { PersonnelStore } from '../../../store/personnel.store';
import { RelatedPersonnelStore } from '../../../store/related-personnel.store';

@Component({
  selector: 'app-personnel-list',
  imports: [
    AsyncPipe,
    NzAvatarModule,
    NzButtonComponent,
    NzTableModule,
    NzTooltipModule,
    IconComponent,
    BearerPipe,
    PersonnelStatusColorPipe,
    PersonnelStatusPipe,
    OrgStatusColorPipe,
    OrgStatusPipe,
    BearerPipe,
    AsyncPipe,
    NzSpinComponent,
    PersonnelRelationPipe,
  ],
  providers: [BearerPipe],
  templateUrl: './personnel-list.html',
})
export class PersonnelList implements OnChanges {
  protected readonly session = inject(SessionService);
  protected can(permission: string): boolean { return this.session.hasPermission(permission); }
  readonly filters = input<Partial<PersonnelRequest>>();
  readonly actionSelected = output<PersonnelActionEvent>();
  readonly relatedPersonnelActionSelected = output<RelatedPersonnelActionEvent>();
  readonly selectionChange = output<PersonnelView[]>();
  storeId = 'personnel-list';
  pageIndex = PERSONNEL_FIRST_PAGE;
  pageSize = PERSONNEL_PAGE_SIZE;
  request: PersonnelRequest = { page: PERSONNEL_FIRST_PAGE, limit: PERSONNEL_PAGE_SIZE };
  private readonly store = inject(PersonnelStore);
  protected readonly relatedPersonnelStore = inject(RelatedPersonnelStore);
  private readonly service = inject(PersonnelService);
  private readonly relatedPersonnelService = inject(RelatedPersonnelService);
  private readonly messages = inject(NzMessageService);
  private readonly imageService = inject(NzImageService);
  private readonly bearerPipe = inject(BearerPipe);
  private readonly destroyRef = inject(DestroyRef);
  private readonly errors = inject(ErrorHandler);
  protected readonly configStore = inject(ConfigStore);
  protected readonly unavailableAvatarUrls = signal<ReadonlySet<string>>(new Set());
  data: Signal<PersonnelView[] | undefined> = this.store.selectListData(this.storeId);
  meta: Signal<PaginationMeta | undefined> = this.store.selectListMeta(this.storeId);
  loading: Signal<boolean | undefined> = this.store.isListLoading(this.storeId);

  readonly listError = this.store.selectListError(this.storeId);
  deleteLoading = signal(false);
  expandSet = new Set<string | number>();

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

  queryParamsChanged(event: NzTableQueryParams): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this.request = { ...this.request, ...this.filters(), page: event.pageIndex, limit: event.pageSize };
    this.getData();
  }

  getData(): void {
    this.store.loadList({ storeId: this.storeId, params: this.request });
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

  delete(personnel: PersonnelView): void {
    if (this.deleteLoading()) return;
    this.deleteLoading.set(true);
    defer(() => this.service.delete(personnel.id))
      .pipe(
        takeUntil(this.session.requestsCancelled$),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.deleteLoading.set(false)),
      )
      .subscribe({
        next: () => {
          this.messages.success('پرسنل باموفقیت حذف شد');
          this.refreshList('delete');
        },
        error: (error: unknown) => this.errors.handleError(error),
      });
  }

  deleteRelatedPersonnel(relatedPersonnel: CompanionView): void {
    if (this.deleteLoading()) return;
    this.deleteLoading.set(true);
    defer(() => this.relatedPersonnelService.delete(relatedPersonnel.id))
      .pipe(
        takeUntil(this.session.requestsCancelled$),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.deleteLoading.set(false)),
      )
      .subscribe({
        next: () => {
          this.messages.success('همراه پرسنل باموفقیت حذف شد');
          this.getRelatedPersonnel(relatedPersonnel.parentId);
        },
        error: (error: unknown) => this.errors.handleError(error),
      });
  }

  protected avatarUrl(avatar: string): string {
    return new URL(avatar, environment.adminDownloadUrl).href;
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

  onExpand(id: string | number): void {
    if (this.relatedPersonnelStore.isListLoading(id)()) {
      return;
    }
    this.expandSet.add(id);
    if (!this.relatedPersonnelStore.selectList(id)() || this.relatedPersonnelStore.selectListError(id)()) {
      this.getRelatedPersonnel(id);
    }
  }

  getRelatedPersonnel(id: string | number): void {
    const request: RelatedPersonnelRequest = {
      page: -1,
      parentId: id,
      limit: 10,
    };
    this.relatedPersonnelStore.loadAll({ storeId: id, params: request });
  }

  onCollapse(id: string | number): void {
    this.expandSet.delete(id);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['filters']?.previousValue) {
      this.pageIndex = PERSONNEL_FIRST_PAGE;
      this.request = { ...this.request, ...this.filters(), page: 1 };
      this.getData();
    }
  }
}
