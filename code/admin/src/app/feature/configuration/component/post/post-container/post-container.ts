import {
  afterNextRender,
  Component,
  DestroyRef,
  inject,
  Injector,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NzDividerComponent } from 'ng-zorro-antd/divider';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { filter, takeUntil } from 'rxjs';
import { mapApiError } from '../../../../../core/api/api-error';
import { SessionService } from '../../../../../core/service/session.service';
import { PostService } from '../../../service/post';
import { ModeType } from '../../../../../core/model/crud-mode';
import { ConfirmService } from '../../../../../pattern/confirm/service/confirm';
import { ImportExport } from '../../../../../pattern/export/component/import-export/import-export';
import {
  ImportExportData,
  ImportExportResult,
} from '../../../../../pattern/export/model/import-export.model';
import { PostActionEvent, PositionView, PostFormValue, PostRequest } from '../../../model/post.model';
import {
  hierarchicalImportExportData,
  HierarchicalSpreadsheetRow,
  localImportConfirmationMessage,
} from '../../configuration-import-export';
import { PostActionBar } from '../post-action-bar/post-action-bar';

import { Action } from '../../../../../core/model/action';
import { PostFormDrawer } from '../post-form-drawer/post-form-drawer';
import { PostInfoDrawer } from '../post-info-drawer/post-info-drawer';
import { PostList } from '../post-list/post-list';

@Component({
  imports: [PostActionBar, NzDividerComponent, PostFormDrawer, PostInfoDrawer, PostList],
  selector: 'app-post-container',
  templateUrl: './post-container.html',
})
export class PostContainer {
  postListRef = viewChild(PostList);
  newDrawerOpen = signal(false);
  infoDrawerOpen = signal(false);

  request: Partial<PostRequest> = {};

  postAction = signal<PostActionEvent | null>(null);

  selectedPosts = signal<PositionView[]>([]);
  selectedPost = signal<PostFormValue | undefined>(undefined);
  readonly importedPosts = signal<HierarchicalSpreadsheetRow[]>([]);
  readonly importExportOpen = signal(false);

  protected readonly ModeType = ModeType;

  private readonly confirmService = inject(ConfirmService);
  private readonly modalService = inject(NzModalService);
  private readonly messageService = inject(NzMessageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly service = inject(PostService);
  private readonly session = inject(SessionService);
  private readonly fileTitle =
    viewChild.required<TemplateRef<Record<string, never>>>('postFileTitle');
  private activeImportExport?: NzModalRef<
    ImportExport<HierarchicalSpreadsheetRow>,
    ImportExportResult<HierarchicalSpreadsheetRow>
  >;

  constructor() {
    this.destroyRef.onDestroy(() => this.activeImportExport?.destroy());
    this.session.contextChanged$.pipe(takeUntilDestroyed()).subscribe(() => { this.newDrawerOpen.set(false); this.infoDrawerOpen.set(false); this.selectedPost.set(undefined); this.postAction.set(null); this.selectedPosts.set([]); });
  }

  openImportExport(event: MouseEvent): void {
    const trigger = event.currentTarget;
    if (!(trigger instanceof HTMLButtonElement)) return;
    if (this.importExportOpen() || this.postListRef()?.loading()) return;
    const modal = this.modalService.create<
      ImportExport<HierarchicalSpreadsheetRow>,
      ImportExportData<HierarchicalSpreadsheetRow>,
      ImportExportResult<HierarchicalSpreadsheetRow>
    >({
      nzTitle: this.fileTitle(),
      nzContent: ImportExport,
      nzData: hierarchicalImportExportData('post', this.postListRef()?.data() ?? []),
      nzDirection: 'rtl',
      nzFooter: null,
      nzWidth: 'min(720px, calc(100vw - 32px))',
      nzCentered: true,
    });
    this.activeImportExport = modal;
    this.importExportOpen.set(true);
    modal.afterClose.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((result) => {
      this.activeImportExport = undefined;
      this.importExportOpen.set(false);
      afterNextRender(
        {
          write: () => {
            if (trigger.isConnected && !trigger.disabled) trigger.focus({ preventScroll: true });
          },
        },
        { injector: this.injector },
      );
      if (result?.action === 'import') {
        this.importedPosts.set(result.result.data);
        this.messageService.info(
          localImportConfirmationMessage(result.result.data.length, 'سمت‌ها'),
          { nzDuration: 6000 },
        );
      }
    });
  }

  onPostAction($event: PostActionEvent) {
    const permission = $event.action === 'view' ? 'read' : $event.action === 'edit' ? 'update' : 'delete';
    if (!this.session.hasPermission(`positions.${permission}`)) return;
    if ($event.action === 'view' || $event.action === 'edit') {
      this.service.get($event.post.id).pipe(takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef)).subscribe({
        next: post => { this.postAction.set({ ...$event, post }); this.selectedPost.set(post); if ($event.action === 'edit') this.newDrawerOpen.set(true); else this.infoDrawerOpen.set(true); },
        error: (error: unknown) => this.messageService.error(mapApiError(error).message),
      });
      return;
    }
    this.postAction.set($event);
    switch ($event.action) {
      case 'delete': {
        this.confirmService
          .confirm({
            title: 'حذف سمت',
            message: `آیا از حذف سمت "${$event.post.name}" اطمینان دارید؟`,
            variant: 'danger',
          })
          .pipe(filter(Boolean), takeUntil(this.session.requestsCancelled$), takeUntilDestroyed(this.destroyRef))
          .subscribe(() => {
            this.postListRef()?.delete($event.post);
          });
        break;
      }
    }
  }

  onSelection(selected: PositionView[]) {
    this.selectedPosts.set(selected);
  }

  onNewPost(): void {
    if (!this.session.hasPermission('positions.create')) return;
    this.selectedPost.set(undefined);
    this.postAction.set(null);
    this.newDrawerOpen.set(true);
  }

  filter($event: Partial<PostRequest>): void {
    this.request = {
      ...this.request,
      ...$event,
    };
  }

  onUpsert(action: Action): void {
    this.postListRef()?.refreshList(action);
  }

  onClearAll(): void {
    this.selectedPosts.set([]);
    this.postListRef()?.clearAllSelected();
  }
}
