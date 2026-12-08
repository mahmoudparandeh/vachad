import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';
import { NzMessageService } from 'ng-zorro-antd/message';
import { ImageCroppedEvent } from 'ngx-image-cropper';
import { CropperModalComponent } from './cropper-modal.component';

function buildCrop(
  blob = new Blob(['actual cropped bytes'], { type: 'image/jpeg' }),
): ImageCroppedEvent {
  return {
    blob,
    width: 50,
    height: 40,
    imagePosition: { x1: 0, x2: 50, y1: 0, y2: 40 },
    cropperPosition: { x1: 0, x2: 50, y1: 0, y2: 40 },
  };
}

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsText(blob);
  });
}

function setup() {
  const modal = { updateConfig: vi.fn(), destroy: vi.fn() };
  const messages = { error: vi.fn() };
  const errors = { handleError: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      { provide: NZ_MODAL_DATA, useValue: { imageUrl: 'blob:source', fileName: 'portrait.png' } },
      { provide: NzModalRef, useValue: modal },
      { provide: NzMessageService, useValue: messages },
      { provide: ErrorHandler, useValue: errors },
    ],
  });
  const cropper = TestBed.runInInjectionContext(() => new CropperModalComponent());
  return { cropper, modal, messages, errors };
}

describe('CropperModalComponent file output', () => {
  it('does not produce an upload file before a crop is available', () => {
    expect(setup().cropper.getFile()).toBeNull();
  });

  it('returns the crop bytes with a filename matching its actual JPEG output and enables confirmation', async () => {
    const { cropper, modal } = setup();
    const crop = buildCrop();
    cropper.onImageCropped(crop);
    const file = cropper.getFile();
    expect(file?.name).toBe('portrait.jpg');
    expect(file?.type).toBe('image/jpeg');
    expect(file?.size).toBe(crop.blob?.size);
    expect(modal.updateConfig).toHaveBeenCalledWith({ nzOkDisabled: false });
  });

  it('closes a failed crop without returning an original or empty file and reports the failure', () => {
    const { cropper, modal, messages, errors } = setup();
    cropper.onImageCropped(buildCrop());
    cropper.onLoadImageFailed();
    expect(cropper.getFile()).toBeNull();
    expect(modal.destroy).toHaveBeenCalledOnce();
    expect(messages.error).toHaveBeenCalledOnce();
    expect(errors.handleError).toHaveBeenCalledOnce();
  });

  it('prevents confirming an old crop while a transform is still being processed', () => {
    const { cropper, modal } = setup();
    cropper.onImageCropped(buildCrop());
    cropper.onCropStart();
    expect(cropper.getFile()).toBeNull();
    expect(modal.updateConfig).toHaveBeenLastCalledWith({ nzOkDisabled: true });
  });

  it('immediately invalidates the previous file when a rotation is clicked', async () => {
    const { cropper, modal } = setup();
    cropper.onImageCropped(buildCrop());

    cropper.rotateRight();

    expect(cropper.getFile()).toBeNull();
    expect(modal.updateConfig).toHaveBeenLastCalledWith({ nzOkDisabled: true });
    cropper.onCropStart();
    cropper.onImageCropped(buildCrop(new Blob(['rotated right'], { type: 'image/jpeg' })));
    expect(await readBlob(cropper.getFile()!)).toBe('rotated right');
  });

  it('keeps intermediate rotation files unavailable until rapid mixed-direction clicks finish', async () => {
    const { cropper, modal } = setup();
    cropper.onImageCropped(buildCrop());

    cropper.rotateRight();
    cropper.rotateRight();
    cropper.rotateLeft();
    cropper.onCropStart();
    cropper.onImageCropped(buildCrop(new Blob(['first right'], { type: 'image/jpeg' })));
    expect(cropper.getFile()).toBeNull();
    expect(modal.updateConfig).toHaveBeenLastCalledWith({ nzOkDisabled: true });
    cropper.onCropStart();
    cropper.onImageCropped(buildCrop(new Blob(['second right'], { type: 'image/jpeg' })));
    expect(cropper.getFile()).toBeNull();
    cropper.onCropStart();
    cropper.onImageCropped(buildCrop(new Blob(['final right'], { type: 'image/jpeg' })));

    expect(await readBlob(cropper.getFile()!)).toBe('final right');
    expect(modal.updateConfig).toHaveBeenLastCalledWith({ nzOkDisabled: false });
  });

  it('waits for outstanding crops before publishing a file or processing a queued rotation', () => {
    const { cropper, modal } = setup();
    cropper.onImageCropped(buildCrop());
    cropper.onCropStart();
    cropper.onCropStart();
    cropper.rotateLeft();

    cropper.onImageCropped(buildCrop());
    expect(cropper.getFile()).toBeNull();
    cropper.onImageCropped(buildCrop());
    expect(cropper.getFile()).toBeNull();
    expect(modal.updateConfig).toHaveBeenLastCalledWith({ nzOkDisabled: true });
    cropper.onCropStart();
    cropper.onImageCropped(buildCrop());
    expect(cropper.getFile()).toBeInstanceOf(File);
  });

  it('preserves a valid file when reset is clicked on an unchanged image', () => {
    const { cropper, modal } = setup();
    cropper.onImageCropped(buildCrop());
    modal.updateConfig.mockClear();

    cropper.reset();

    expect(cropper.getFile()).toBeInstanceOf(File);
    expect(modal.updateConfig).not.toHaveBeenCalled();
  });
});
