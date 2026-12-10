import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { form, FormField } from '@angular/forms/signals';
import { FileUploader } from '../../../../pattern/file-uploader/file-uploader';
import { FilesApi, type UploadedFile } from '../../../../core/files/files-api';
import { Session } from '../../../../core/auth/session';
import { Diagnostics } from '../../../../core/diagnostics/diagnostics';
import { appError } from '../../../../core/api/app-error';
@Component({
  selector: 'vc-files-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FileUploader, NzButtonModule, NzInputModule, FormField],
  templateUrl: './files-page.html',
})
export class FilesPage {
  readonly session = inject(Session);
  private readonly api = inject(FilesApi);
  private readonly diagnostics = inject(Diagnostics);
  readonly id = signal('');
  readonly publicName = signal('');
  readonly idControl = form(this.id);
  readonly publicNameControl = form(this.publicName);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  uploaded(file: UploadedFile): void {
    this.id.set(file.id);
    if (file.visibility === 'PUBLIC') this.publicName.set(file.filename);
  }
  async download(publicFile = false): Promise<void> {
    this.busy.set(true);
    try {
      const blob = publicFile
        ? await this.api.downloadPublic(this.publicName())
        : await this.api.download(this.id());
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = publicFile ? this.publicName() : this.id();
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy.set(false);
    }
  }
  async remove(): Promise<void> {
    if (!window.confirm('فایل با شناسه ' + this.id() + ' حذف شود؟')) return;
    this.busy.set(true);
    try {
      await this.api.remove(this.id());
      this.notice.set('فایل حذف شد و دیگر قابل دریافت نیست.');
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
