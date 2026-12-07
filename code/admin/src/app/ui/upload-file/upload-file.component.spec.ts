import { HttpEvent, HttpResponse, provideHttpClient } from '@angular/common/http';
import { ErrorHandler } from '@angular/core';
import { fireEvent, render, waitFor } from '@testing-library/angular';
import { NzMessageService } from 'ng-zorro-antd/message';
import { ModalOptions, NzModalService } from 'ng-zorro-antd/modal';
import { Subject } from 'rxjs';
import { FileResponse } from '../../core/model/file-response';
import { FileUploadService } from '../../core/service/file-upload.service';
import { CropperModalComponent, CropperModalData } from '../cropper-modal/cropper-modal.component';
import { UploadFileComponent } from './upload-file.component';

function buildFile(name = 'portrait.png', type = 'image/png', content = 'original image content') {
  return new File([content], name, { type });
}

function buildResponse(): FileResponse {
  return {
    data: {
      name: 'portrait.jpg',
      path: 'uploads/portrait.jpg',
      downloadUrl: 'https://download.example.test/portrait.jpg',
      disk: 'local',
      mime: 'image/jpeg',
      size: 23,
      uploadedById: 1,
      id: 'file-1',
      createdAt: '2026-12-03',
      updatedAt: '2026-12-03',
    },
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

async function setup(existing = '') {
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: vi.fn(() => 'blob:crop-source'),
  });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
  const closed = new Subject<File | undefined>();
  const modal = {
    afterClose: closed,
    destroy: vi.fn(),
    close: vi.fn((file: File) => closed.next(file)),
    getElement: () => document.createElement('div'),
  };
  const modals = {
    create: vi
      .fn<(options: ModalOptions<CropperModalComponent, CropperModalData, File>) => typeof modal>()
      .mockReturnValue(modal),
  };
  const events = new Subject<HttpEvent<FileResponse>>();
  const uploads = { uploadFile: vi.fn<FileUploadService['uploadFile']>().mockReturnValue(events) };
  const uploaded = vi.fn();
  const messages = { error: vi.fn() };
  const errors = { handleError: vi.fn() };
  const { fixture, container } = await render(UploadFileComponent, {
    inputs: {
      acceptsExtensions: '.png,.jpg,.pdf',
      showPreview: true,
      isPublic: true,
      allowReset: true,
      uploadedFileLink: existing,
    },
    on: { fileUploaded: uploaded },
    providers: [
      provideHttpClient(),
      { provide: FileUploadService, useValue: uploads },
      { provide: NzModalService, useValue: modals },
      { provide: NzMessageService, useValue: messages },
      { provide: ErrorHandler, useValue: errors },
    ],
  });
  const input = container.querySelector('input[type="file"]');
  if (!(input instanceof HTMLInputElement)) throw new Error('Missing upload input');
  return { fixture, container, input, modals, uploads, closed, events, uploaded, messages, errors };
}

describe('UploadFileComponent image cropping', () => {
  it('opens the existing cropper before making an image upload request', async () => {
    const { input, modals, uploads } = await setup();

    fireEvent.change(input, { target: { files: [buildFile()] } });

    await waitFor(() => expect(modals.create).toHaveBeenCalledOnce());
    expect(modals.create).toHaveBeenCalledWith(
      expect.objectContaining({ nzContent: CropperModalComponent }),
    );
    expect(uploads.uploadFile).not.toHaveBeenCalled();
  });

  it('uploads the confirmed cropped content exactly once and emits the canonical path with a download preview', async () => {
    const { input, modals, uploads, closed, events, uploaded, container, fixture } = await setup();
    const cropped = buildFile('portrait.jpg', 'image/jpeg', 'cropped image bytes');
    fireEvent.change(input, { target: { files: [buildFile()] } });
    closed.next(cropped);

    await waitFor(() => expect(uploads.uploadFile).toHaveBeenCalledOnce());
    const payload = uploads.uploadFile.mock.calls[0][0].get('file');
    expect(payload).toBeInstanceOf(File);
    expect((payload as File).name).toBe('portrait.jpg');
    expect((payload as File).type).toBe('image/jpeg');
    expect(await readBlob(payload as File)).toBe('cropped image bytes');
    expect(uploads.uploadFile.mock.calls[0][0].get('isPublic')).toBe('true');
    fireEvent.change(input, { target: { files: [buildFile()] } });
    expect(modals.create).toHaveBeenCalledOnce();
    expect(uploads.uploadFile).toHaveBeenCalledOnce();

    events.next(new HttpResponse({ body: buildResponse() }));
    events.complete();
    await fixture.whenStable();
    expect(uploaded).toHaveBeenCalledExactlyOnceWith('uploads/portrait.jpg');
    expect(container.querySelector('img')?.getAttribute('src')).toBe(
      buildResponse().data.downloadUrl,
    );
    expect(fixture.componentInstance.loading()).toBe(false);
    expect(fixture.componentInstance.uploading()).toBe(false);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:crop-source');
  });

  it('cancels without a request or value loss and permits selecting the same image again', async () => {
    const { input, closed, uploads, uploaded, modals, container, fixture } = await setup(
      'https://existing.example.test/avatar.jpg',
    );
    const source = buildFile();
    fireEvent.change(input, { target: { files: [source] } });
    closed.next(undefined);
    await fixture.whenStable();

    expect(uploads.uploadFile).not.toHaveBeenCalled();
    expect(uploaded).not.toHaveBeenCalled();
    expect(container.querySelector('img')?.getAttribute('src')).toBe(
      'https://existing.example.test/avatar.jpg',
    );
    expect(input.value).toBe('');
    fireEvent.change(input, { target: { files: [source] } });
    expect(modals.create).toHaveBeenCalledTimes(2);
  });

  it('uploads a nonimage directly with its original filename, MIME and bytes', async () => {
    const { input, uploads, modals } = await setup();
    fireEvent.change(input, {
      target: { files: [buildFile('document.pdf', 'application/pdf', 'original PDF bytes')] },
    });

    await waitFor(() => expect(uploads.uploadFile).toHaveBeenCalledOnce());
    const payload = uploads.uploadFile.mock.calls[0][0].get('file') as File;
    expect(payload.name).toBe('document.pdf');
    expect(payload.type).toBe('application/pdf');
    expect(await readBlob(payload)).toBe('original PDF bytes');
    expect(modals.create).not.toHaveBeenCalled();
  });

  it('preserves the previous preview after upload failure and allows retrying', async () => {
    const {
      input,
      uploads,
      events,
      closed,
      messages,
      errors,
      uploaded,
      container,
      fixture,
      modals,
    } = await setup('https://existing.example.test/avatar.jpg');
    const failure = new Error('upload failed');
    fireEvent.change(input, { target: { files: [buildFile()] } });
    closed.next(buildFile('portrait.jpg', 'image/jpeg', 'cropped'));
    events.error(failure);
    await fixture.whenStable();

    expect(uploads.uploadFile).toHaveBeenCalledOnce();
    expect(uploaded).not.toHaveBeenCalled();
    expect(container.querySelector('img')?.getAttribute('src')).toBe(
      'https://existing.example.test/avatar.jpg',
    );
    expect(messages.error).toHaveBeenCalledOnce();
    expect(errors.handleError).toHaveBeenCalledWith(failure);
    expect(fixture.componentInstance.loading()).toBe(false);
    expect(fixture.componentInstance.uploading()).toBe(false);
    fireEvent.change(input, { target: { files: [buildFile()] } });
    expect(modals.create).toHaveBeenCalledTimes(2);
  });

  it('keeps reset disabled during cropping and restores it after cancellation', async () => {
    const { input, container, closed, fixture, uploaded } = await setup(
      'https://existing.example.test/avatar.jpg',
    );
    const reset = container.querySelector('button[aria-label="حذف فایل"]');
    fireEvent.change(input, { target: { files: [buildFile()] } });
    await fixture.whenStable();
    expect((reset as HTMLButtonElement).disabled).toBe(true);
    closed.next(undefined);
    await fixture.whenStable();
    expect((reset as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(reset!);
    expect(uploaded).toHaveBeenCalledExactlyOnceWith(null);
  });

  it('shows the top-left delete button after a cropped upload, clears the preview/value, and allows the same file again', async () => {
    const { input, container, closed, events, fixture, uploaded, modals } = await setup();
    const source = buildFile();
    fireEvent.change(input, { target: { files: [source] } });
    closed.next(buildFile('portrait.jpg', 'image/jpeg', 'cropped'));
    events.next(new HttpResponse({ body: buildResponse() }));
    events.complete();
    await fixture.whenStable();

    const reset = container.querySelector('button[aria-label="حذف فایل"]');
    expect(reset).not.toBeNull();
    expect((reset as HTMLButtonElement).disabled).toBe(false);
    expect(container.querySelector('img')?.getAttribute('src')).toBe(
      buildResponse().data.downloadUrl,
    );
    fireEvent.click(reset!);
    await fixture.whenStable();
    expect(uploaded.mock.calls).toEqual([['uploads/portrait.jpg'], [null]]);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('button[aria-label="حذف فایل"]')).toBeNull();
    fireEvent.change(input, { target: { files: [source] } });
    expect(modals.create).toHaveBeenCalledTimes(2);
  });

  it('cleans up a pending crop when the uploader is destroyed', async () => {
    const { input, fixture, closed, uploads } = await setup();
    fireEvent.change(input, { target: { files: [buildFile()] } });
    fixture.destroy();
    closed.next(buildFile('portrait.jpg', 'image/jpeg', 'cropped'));
    expect(uploads.uploadFile).not.toHaveBeenCalled();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:crop-source');
  });
});
