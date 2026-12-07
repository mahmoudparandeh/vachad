import { inject, Service } from '@angular/core';
import { map } from 'rxjs';
import { ApiClient } from '../api/api-client';

@Service()
export class FilesApiService {
  private readonly api = inject(ApiClient);
  uploadAvatar(file: File) {
    const body = new FormData();
    body.append('file', file, file.name);
    body.append('visibility', 'PUBLIC');
    return this.api.request('POST /files', { body }).pipe(map(response => response.data));
  }
}
