import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { form, FormField, max, min } from '@angular/forms/signals';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzUploadModule, type NzUploadFile } from 'ng-zorro-antd/upload';
import { FilesApi, type UploadedFile } from '../../core/files/files-api';
import { Diagnostics } from '../../core/diagnostics/diagnostics';
import { appError } from '../../core/api/app-error';
@Component({
  selector: 'vc-file-uploader',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NzButtonModule,
    NzIconModule,
    FormField,
    NzSelectModule,
    NzInputNumberModule,
    NzUploadModule,
  ],
  templateUrl: './file-uploader.html',
})
export class FileUploader {
  readonly imageOnly = input(false);
  readonly uploaded = output<UploadedFile>();
  private readonly api = inject(FilesApi);
  private readonly diagnostics = inject(Diagnostics);
  readonly file = signal<File | null>(null);
  readonly preview = signal('');
  readonly zoom = signal(1);
  readonly zoomControl = form(this.zoom, (path) => { min(path, 1); max(path, 3); });
  readonly busy = signal(false);
  readonly error = signal('');
  readonly visibility = signal<'PUBLIC' | 'PRIVATE'>('PRIVATE');
  readonly visibilityControl = form(this.visibility);
  readonly fileList = signal<NzUploadFile[]>([]);
  readonly result = signal<UploadedFile | null>(null);
  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.preview()) URL.revokeObjectURL(this.preview());
    });
  }
  readonly beforeUpload = (item: NzUploadFile): boolean => {
    const file = item instanceof File ? item : item.originFileObj;
    if (!(file instanceof File)) return false;
    this.error.set('');
    this.result.set(null);
    if (file.size > 10 * 1024 * 1024) {
      this.error.set('حد پیش‌فرض بارگذاری ۱۰ مگابایت است.');
      return false;
    }
    if (this.imageOnly() && !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      this.error.set('فقط تصویر PNG، JPEG یا WebP مجاز است.');
      return false;
    }
    if (this.preview()) URL.revokeObjectURL(this.preview());
    this.preview.set(
      ['image/png', 'image/jpeg', 'image/webp'].includes(file.type)
        ? URL.createObjectURL(file)
        : '',
    );
    this.file.set(file);
    this.fileList.set([
      { uid: item.uid, name: file.name, size: file.size, type: file.type, originFileObj: file },
    ]);
    this.zoom.set(1);
    return false;
  };
  readonly removeFile = (): boolean => {
    if (this.busy()) return false;
    if (this.preview()) URL.revokeObjectURL(this.preview());
    this.preview.set('');
    this.file.set(null);
    this.fileList.set([]);
    this.result.set(null);
    this.error.set('');
    return true;
  };
  async crop(): Promise<void> {
    const file = this.file();
    if (!file || !this.preview()) return;
    this.busy.set(true);
    try {
      const image = new Image();
      image.src = this.preview();
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('CANVAS_UNAVAILABLE');
      const side = Math.min(image.naturalWidth, image.naturalHeight) / this.zoom();
      context.drawImage(
        image,
        (image.naturalWidth - side) / 2,
        (image.naturalHeight - side) / 2,
        side,
        side,
        0,
        0,
        512,
        512,
      );
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (value) => (value ? resolve(value) : reject(new Error('IMAGE_ENCODING_FAILED'))),
          'image/png',
        ),
      );
      const cropped = new File([blob], 'avatar.png', { type: 'image/png' });
      URL.revokeObjectURL(this.preview());
      this.file.set(cropped);
      this.preview.set(URL.createObjectURL(cropped));
      this.fileList.update((files) =>
        files.map((item) => ({
          ...item,
          name: cropped.name,
          size: cropped.size,
          originFileObj: cropped,
        })),
      );
      this.zoom.set(1);
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }
  async upload(): Promise<void> {
    const file = this.file();
    if (!file || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const result = await this.api.upload(file, this.visibility());
      this.result.set(result);
      this.uploaded.emit(result);
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }
  private fail(error: unknown): void {
    const mapped = appError(error);
    this.diagnostics.handleError(mapped);
    this.error.set(mapped.message);
  }
}
