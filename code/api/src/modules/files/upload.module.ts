import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';

import type { UploadConfig } from '@config/configuration';

/**
 * Registers Multer once with the environment-driven size limit and exports it
 * so every FileInterceptor in the application uses the same configuration.
 */
@Module({
  imports: [
    MulterModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const upload = configService.getOrThrow<UploadConfig>('upload');
        return { limits: { fileSize: upload.maxFileSize } };
      },
    }),
  ],
  exports: [MulterModule],
})
export class UploadModule {}
