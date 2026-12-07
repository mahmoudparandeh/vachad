import { Component, input, output, signal } from '@angular/core';
import { NzIconDirective } from 'ng-zorro-antd/icon';
import { NzProgressComponent } from 'ng-zorro-antd/progress';
import { FileResponse, FileUploadStatus } from '../../core/model/file-response';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-file-upload',
  imports: [NzIconDirective, IconComponent, NzProgressComponent],
  templateUrl: './file-upload.component.html',
  styleUrl: './file-upload.component.less',
})
export class FileUploadComponent {
  fileUploadStatus = input(undefined, {
    transform: (value: FileUploadStatus) => {
      this.data = value.data;
      this.file = value.file;
      if (value?.inProgress) {
        this.setInProgressMode();
        this.progress.update(() => value.progress);
      } else if (value?.isSuccess && this.data?.data?.path) {
        this.setInCompletedMode();
      } else if (!value?.isSuccess && !value?.inProgress) {
        this.setInErrorMode();
      }
      return value;
    },
  });

  complete = output<File | undefined>();
  delete = output<File | undefined>();
  error = output<File | undefined>();
  cancel = output<File | undefined>();

  file?: File | null;
  data?: FileResponse;
  progress = signal(0);

  isCompleted = signal(false);
  hasError = signal(false);
  inProgress = signal(false);

  onClickDelete() {
    this.delete.emit(this.file!);
  }

  private setInProgressMode() {
    this.inProgress.set(true);
    this.isCompleted.set(false);
    this.hasError.set(false);
  }

  private setInCompletedMode() {
    this.progress.set(100);
    this.isCompleted.set(true);
    this.inProgress.set(false);
    this.hasError.set(false);
    this.complete.emit(this.file!);
  }

  private setInErrorMode() {
    this.hasError.set(true);
    this.isCompleted.set(false);
    this.inProgress.set(false);
    this.error.emit(this.file!);
  }
}
