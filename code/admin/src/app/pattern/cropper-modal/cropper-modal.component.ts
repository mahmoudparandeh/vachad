import { Component, ErrorHandler, inject, signal } from '@angular/core';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzTooltipDirective } from 'ng-zorro-antd/tooltip';
import { ImageCroppedEvent, ImageCropperComponent, ImageTransform } from 'ngx-image-cropper';
import { ConfigStore } from '../../core/store/config.store';
import { IconComponent } from '../../ui/icon/icon.component';

export interface CropperModalData {
  imageUrl: string;
  fileName: string;
}

@Component({
  selector: 'app-cropper-modal',
  imports: [ImageCropperComponent, NzButtonComponent, NzTooltipDirective, IconComponent],
  templateUrl: './cropper-modal.component.html',
})
export class CropperModalComponent {
  imageUrl: string | null = null;
  readonly transform = signal<ImageTransform>({
    translateUnit: 'px',
    scale: 1,
    rotate: 0,
    flipH: false,
    flipV: false,
    translateH: 0,
    translateV: 0,
  });
  readonly canvasRotation = signal(0);
  readonly processing = signal(true);
  readonly loaded = signal(false);
  private readonly rotations: number[] = [];
  private pendingCrops = 0;
  blob?: Blob | null;
  protected readonly configStore = inject(ConfigStore);
  private readonly modalData = inject<CropperModalData>(NZ_MODAL_DATA);
  private readonly modal = inject(NzModalRef, { optional: true });
  private readonly messages = inject(NzMessageService);
  private readonly errorHandler = inject(ErrorHandler);

  constructor() {
    this.imageUrl = this.modalData.imageUrl;
  }

  rotateLeft(): void {
    this.rotate(-1);
  }

  rotateRight(): void {
    this.rotate(1);
  }

  zoomOut() {
    this.invalidateCrop();
    this.processing.set(true);
    this.transform.update((transform) => ({ ...transform, scale: transform.scale! - 0.1 }));
  }

  zoomIn() {
    this.invalidateCrop();
    this.processing.set(true);
    this.transform.update((transform) => ({ ...transform, scale: transform.scale! + 0.1 }));
  }

  flipHorizontal() {
    this.invalidateCrop();
    this.processing.set(true);
    this.transform.update((transform) => ({ ...transform, flipH: !transform.flipH }));
  }

  flipVertical() {
    this.invalidateCrop();
    this.processing.set(true);
    this.transform.update((transform) => ({ ...transform, flipV: !transform.flipV }));
  }

  reset(): void {
    const initialTransform: ImageTransform = {
      translateUnit: 'px',
      scale: 1,
      rotate: 0,
      flipH: false,
      flipV: false,
      translateH: 0,
      translateV: 0,
    };
    if (
      this.canvasRotation() === 0 &&
      Object.entries(initialTransform).every(
        ([key, value]) => this.transform()[key as keyof ImageTransform] === value,
      )
    )
      return;
    this.invalidateCrop();
    this.processing.set(true);
    this.canvasRotation.set(0);
    this.transform.set(initialTransform);
  }

  onCropStart(): void {
    this.pendingCrops++;
    this.processing.set(true);
    this.invalidateCrop();
  }

  private invalidateCrop(): void {
    this.blob = null;
    this.modal?.updateConfig({ nzOkDisabled: true });
  }

  onImageCropped(event: ImageCroppedEvent): void {
    this.pendingCrops = Math.max(0, this.pendingCrops - 1);
    if (this.pendingCrops > 0) return;
    this.loaded.set(true);
    this.processing.set(false);
    if (this.rotations.length) {
      this.applyNextRotation();
      return;
    }
    this.blob = event.blob;
    this.modal?.updateConfig({ nzOkDisabled: !this.blob?.size });
  }

  onLoadImageFailed(): void {
    this.blob = null;
    this.messages.error('تصویر قابل پردازش نیست. تصویر دیگری انتخاب کنید.');
    this.errorHandler.handleError(new Error('Image cropper could not load the selected image'));
    this.modal?.destroy();
  }

  getFile(): File | null {
    if (!this.blob?.size) return null;
    const extension = new Map([
      ['image/jpeg', 'jpg'],
      ['image/png', 'png'],
      ['image/webp', 'webp'],
    ]).get(this.blob.type);
    const matchesOutput =
      extension === 'jpg'
        ? /\.jpe?g$/i.test(this.modalData.fileName)
        : this.modalData.fileName.toLowerCase().endsWith(`.${extension}`);
    const fileName =
      extension && !matchesOutput
        ? `${this.modalData.fileName.replace(/\.[^.]+$/, '')}.${extension}`
        : this.modalData.fileName;
    return new File([this.blob], fileName, { type: this.blob.type });
  }

  private rotate(direction: number): void {
    this.rotations.push(direction);
    this.invalidateCrop();
    if (!this.processing()) this.applyNextRotation();
  }

  private applyNextRotation(): void {
    const direction = this.rotations.shift();
    if (direction === undefined) return;
    // canvasRotation reloads asynchronously in ngx-image-cropper 9.1.7.
    // Wait for its crop before applying another rotation, retaining every click.
    this.processing.set(true);
    this.canvasRotation.update((rotation) => rotation + direction);
    this.transform.update((transform) => ({
      ...transform,
      flipH: transform.flipV,
      flipV: transform.flipH,
      translateH: 0,
      translateV: 0,
    }));
  }
}
