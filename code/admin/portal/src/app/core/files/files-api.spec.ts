import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FilesApi } from './files-api';
import { buildEnvelope, buildUploadedFile } from '../testing/factories';
import { vi } from 'vitest';
describe('Generated file contracts', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());
  it('uploads the actual file and explicit visibility using multipart', async () => {
    const file = new File(['synthetic-bytes'], 'avatar.png', { type: 'image/png' });
    const metadata = buildUploadedFile();
    const result = TestBed.inject(FilesApi).upload(file, 'PRIVATE');
    const http = TestBed.inject(HttpTestingController);
    const request = await vi.waitFor(() => http.expectOne('http://localhost:5555/api/v1/admin/files'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect((request.request.body as FormData).get('visibility')).toBe('PRIVATE');
    expect((request.request.body as FormData).get('file')).toBeInstanceOf(File);
    expect(request.request.headers.has('Content-Type')).toBe(false);
    request.flush(buildEnvelope(metadata));
    expect(await result).toEqual(metadata);
  });
  it('downloads a private file by id as binary', async () => {
    const metadata = buildUploadedFile();
    const result = TestBed.inject(FilesApi).download(metadata.id);
    const http = TestBed.inject(HttpTestingController);
    const request = await vi.waitFor(() => http.expectOne('http://localhost:5555/api/v1/admin/files/private/' + metadata.id));
    expect(request.request.responseType).toBe('blob');
    const binary = new Blob(['synthetic']);
    request.flush(binary);
    expect(await result).toBe(binary);
  });
  it('downloads public binary by stored filename including extension', async () => {
    const metadata = buildUploadedFile({ visibility: 'PUBLIC' });
    const result = TestBed.inject(FilesApi).downloadPublic(metadata.filename);
    const http = TestBed.inject(HttpTestingController);
    const request = await vi.waitFor(() =>
      http.expectOne('http://localhost:5555/api/v1/files/public/' + metadata.filename),
    );
    expect(request.request.responseType).toBe('blob');
    const binary = new Blob(['synthetic']);
    request.flush(binary);
    expect(await result).toBe(binary);
  });
});
