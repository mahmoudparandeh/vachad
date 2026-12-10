import { inject, Service } from '@angular/core';
import { Gateway } from '../api/gateway';
import type { FileResponseDto } from '../api/generated';
export type UploadedFile = FileResponseDto;
@Service()
export class FilesApi {
  private readonly gateway = inject(Gateway);
  async upload(file: File, visibility: 'PUBLIC' | 'PRIVATE'): Promise<UploadedFile> {
    const response = await this.gateway.call('postApiV1AdminFiles', { body: { file, visibility } });
    return response.data;
  }
  download(id: string) {
    return this.gateway.privateFile(id);
  }
  downloadPublic(filename: string) {
    return this.gateway.publicFile(filename);
  }
  remove(id: string) {
    return this.gateway.call('deleteApiV1AdminFilesId', { path: { id } });
  }
}
