import { AsyncPipe } from '@angular/common';
import {
  Component,
  DestroyRef,
  ErrorHandler,
  inject,
  input,
  output,
  Renderer2,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzProgressComponent } from 'ng-zorro-antd/progress';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import {
  NzUploadChangeParam,
  NzUploadComponent,
  NzUploadFile,
  NzUploadXHRArgs,
} from 'ng-zorro-antd/upload';
import { finalize, map, Observable, Subscription, take, takeUntil } from 'rxjs';
import { BearerPipe } from '../file-preview/bearer.pipe';
import { FilesApiService } from '../../core/files/files-api.service';
import { SessionService } from '../../core/service/session.service';
import { CropperModalComponent, CropperModalData } from '../cropper-modal/cropper-modal.component';
import { IconComponent } from '../../ui/icon/icon.component';

@Component({
  selector: 'app-upload-file',
  imports: [
    NzUploadComponent,
    IconComponent,
    NzProgressComponent,
    NzTooltipModule,
    BearerPipe,
    AsyncPipe,
  ],
  templateUrl: './upload-file.component.html',
  host: {
    '[class.relative]': 'allowReset()',
    '[class.inline-block]': 'allowReset()',
    '[class.w-fit]': 'allowReset()',
  },
})
export class UploadFileComponent {
  readonly useFilesApi = input(false);
  private readonly filesApi = inject(FilesApiService);
  private readonly session = inject(SessionService);
  acceptsExtensions = input<string>();
  acceptFileTypes = input<string>();
  showPreview = input<boolean>();
  isPublic = input<boolean>();
  uploadedFileLink = input<string>();
  readonly allowReset = input(false);
  readonly resetLabel = input('حذف فایل');
  protected readonly files = signal<NzUploadFile[]>([]);
  protected readonly cropping = signal(false);

  currentUploadedFileLink = signal<string | null>(null);

  fileUploaded = output<string | null>();

  loading = signal(false);
  uploading = signal(false);
  uploadProgress = signal(0);

  private readonly messageService = inject(NzMessageService);
  private readonly modalService = inject(NzModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly errorHandler = inject(ErrorHandler);
  private readonly renderer = inject(Renderer2);

  customUpload = (item: NzUploadXHRArgs): Subscription => {
    // NG-ZORRO keeps the original in `file` and puts the beforeUpload result in `postFile`.
    const file = item.postFile instanceof Blob ? item.postFile : item.file.originFileObj;
    if (!file) {
      item.onError?.(new Error('Missing upload file'), item.file);
      return new Subscription();
    }
    if (this.useFilesApi()) {
      if (!this.session.hasPermission('files.upload')) {
        item.onError?.(new Error('Upload permission is required'), item.file);
        return new Subscription();
      }
      this.loading.set(true);
      this.uploading.set(true);
      const upload =
        file instanceof File ? file : new File([file], item.file.name, { type: file.type });
      return this.filesApi
        .uploadAvatar(upload)
        .pipe(
          takeUntil(this.session.requestsCancelled$),
          takeUntilDestroyed(this.destroyRef),
          finalize(() => {
            this.loading.set(false);
            this.uploading.set(false);
          }),
        )
        .subscribe({
          next: (result) => {
            this.currentUploadedFileLink.set(result.url);
            this.uploadProgress.set(100);
            this.fileUploaded.emit(result.id);
            item.onSuccess?.(result, item.file, null);
          },
          error: (error: unknown) => {
            item.onError?.(error, item.file);
            this.messageService.error('بارگذاری تصویر انجام نشد. دوباره تلاش کنید.');
            this.errorHandler.handleError(error);
          },
        });
    }
    const uploadFile = file instanceof File ? file : new File([file], item.file.name, { type: file.type });
    this.loading.set(true);
    this.uploading.set(true);
    this.uploadProgress.set(0);

    return this.filesApi
      .uploadProgress(uploadFile, this.isPublic() ? 'PUBLIC' : undefined)
      .pipe(
        takeUntil(this.session.requestsCancelled$),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.loading.set(false);
          this.uploading.set(false);
        }),
      )
      .subscribe({
        next: (event) => {
          if (event.kind === 'progress') {
            this.uploadProgress.set(event.progress);
          } else {
            this.uploading.set(false);
            this.uploadProgress.set(100);
            item.onSuccess?.({ data: event.file }, item.file, null);
            const file = event.file;
            this.currentUploadedFileLink.set(file.url);
            this.fileUploaded.emit(file.url);
          }
        },
        error: (err) => {
          this.uploading.set(false);
          this.uploadProgress.set(0);
          item.onError?.(err, item.file);
          this.messageService.error('بارگذاری فایل انجام نشد. دوباره تلاش کنید.');
          this.errorHandler.handleError(err);
        },
      });
  };

  beforeUpload = (file: NzUploadFile): boolean | Observable<File | boolean> => {
    if (this.cropping() || this.uploading()) return false;
    const acceptedTypes = this.acceptFileTypes(); // e.g., "text/csv,application/vnd.ms-excel"
    const acceptedExts = this.acceptsExtensions(); // e.g., ".csv,.xlsx"

    const fileType = file.type;
    const fileName = file.name;

    const isTypeOk = acceptedTypes?.split(',').some((type) => {
      const accepted = type.trim().toLowerCase();
      return (
        accepted === '*/*' ||
        (accepted.endsWith('/*')
          ? fileType?.toLowerCase().startsWith(accepted.slice(0, -1))
          : fileType?.toLowerCase() === accepted)
      );
    });

    const isExtOk = acceptedExts
      ?.split(',')
      .some((ext) => fileName.toLowerCase().endsWith(ext.trim().toLowerCase()));

    if ((acceptedTypes || acceptedExts) && !isTypeOk && !isExtOk) {
      this.messageService.error('Invalid file type or extension.');
      return false;
    }

    const isImage =
      fileType?.startsWith('image/') ||
      /\.(jpe?g|png|webp|gif|bmp|svg|ico|avif|tiff?)$/i.test(fileName);
    if (!isImage) return true;

    const source = file instanceof File ? file : file.originFileObj;
    if (!source) return false;
    const imageUrl = URL.createObjectURL(source);
    this.cropping.set(true);
    try {
      const modal = this.modalService.create<CropperModalComponent, CropperModalData, File>({
        nzTitle: 'برش تصویر',
        nzContent: CropperModalComponent,
        nzData: { imageUrl, fileName },
        nzDirection: 'rtl',
        nzStyle: { textAlign: 'start' },
        nzCentered: true,
        nzWidth: 'min(720px, calc(100vw - 32px))',
        nzBodyStyle: { height: 'min(60vh, 520px)' },
        nzOkText: 'برش و بارگذاری',
        nzCancelText: 'انصراف',
        nzOkDisabled: true,
        nzMaskClosable: false,
        nzOnOk: (cropper) => {
          const cropped = cropper.getFile();
          if (cropped) modal.close(cropped);
          return false;
        },
      });
      // ModalOptions has no accessible-name input; use the same public element API as ImportExport.
      const dialog = modal.getElement();
      this.renderer.setAttribute(dialog, 'aria-label', 'برش تصویر');
      this.renderer.setAttribute(dialog, 'aria-modal', 'true');
      this.renderer.setAttribute(dialog, 'dir', 'rtl');
      return modal.afterClose.pipe(
        take(1),
        map((cropped) => cropped ?? false),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.cropping.set(false);
          URL.revokeObjectURL(imageUrl);
          modal.destroy();
        }),
      );
    } catch (error) {
      this.cropping.set(false);
      URL.revokeObjectURL(imageUrl);
      this.messageService.error('آماده‌سازی تصویر انجام نشد. دوباره تلاش کنید.');
      this.errorHandler.handleError(error);
      return false;
    }
  };

  protected resetFile(): void {
    if (!this.allowReset() || this.cropping() || this.uploading()) return;
    this.currentUploadedFileLink.set(null);
    this.files.set([]);
    this.uploadProgress.set(0);
    this.fileUploaded.emit(null);
  }

  handleChange(ev: NzUploadChangeParam) {
    if (ev?.type === 'removed') {
      this.fileUploaded.emit(null);
    }
  }
}
