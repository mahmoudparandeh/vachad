import { inject, Service } from '@angular/core';
import { filter, map } from 'rxjs';
import { HttpEventType } from '@angular/common/http';
import { ApiClient } from '../api/api-client';
import type { ApiOperations } from '../api/generated-contracts';
import type { FileTransfer } from './file-upload.model';

@Service()
export class FilesApiService {
  private readonly api = inject(ApiClient);
  uploadProgress(file: Blob, visibility?: ApiOperations['POST /files']['body']['visibility']) {
    return this.api.requestEvents('POST /files', { body: { file, visibility } }).pipe(
      filter(event => event.type === HttpEventType.UploadProgress || event.type === HttpEventType.Response),
      map((event): FileTransfer => event.type === HttpEventType.Response && event.body
        ? { kind: 'complete', file: event.body.data }
        : { kind: 'progress', progress: event.type === HttpEventType.UploadProgress && event.total ? Math.round(event.loaded / event.total * 100) : 0 }),
    );
  }
  publicFile(filename: string) { return this.api.request('GET /files/public/{filename}', { params: { filename } }); }
  privateFile(id: string) { return this.api.request('GET /files/private/{id}', { params: { id } }); }
  uploadAvatar(file: File) {
    return this.api.request('POST /files', { body: { file, visibility: 'PUBLIC' } }).pipe(map(response => response.data));
  }
}
