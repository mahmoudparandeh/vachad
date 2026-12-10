import { Module } from '@nestjs/common';

import { RbacModule } from '@modules/rbac/rbac.module';
import { FileValidationService } from './file-validation.service';
import { FilesController, PublicFilesController } from './files.controller';
import { FilesService } from './files.service';
import { LocalStorageProvider } from './storage/local-storage.provider';
import { STORAGE_PROVIDER } from './storage/storage-provider.interface';
import { UploadModule } from './upload.module';

@Module({
  imports: [RbacModule, UploadModule],
  controllers: [FilesController, PublicFilesController],
  providers: [
    FilesService,
    FileValidationService,
    { provide: STORAGE_PROVIDER, useClass: LocalStorageProvider },
  ],
  exports: [FilesService],
})
export class FilesModule {}
