import { extname } from 'node:path';

import { BadRequestException, Injectable, PayloadTooLargeException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { fromBuffer as fileTypeFromBuffer } from 'file-type';

import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import type { UploadConfig } from '@config/configuration';

export interface ValidatedFile {
  mimeType: string;
  extension: string;
}

/**
 * Validates an upload against three independent signals:
 *   1. the extension in the original filename,
 *   2. the client-provided MIME type,
 *   3. the magic bytes detected from the buffer.
 * The detected values are authoritative; a mismatch is rejected.
 */
@Injectable()
export class FileValidationService {
  constructor(private readonly configService: ConfigService) {}

  async validate(file: Express.Multer.File | undefined): Promise<ValidatedFile> {
    if (!file || !file.buffer || file.size === 0) {
      throw this.badRequest(MESSAGES.FILE_REQUIRED);
    }

    const upload = this.configService.getOrThrow<UploadConfig>('upload');
    if (file.buffer.length > upload.maxFileSize || file.size > upload.maxFileSize) {
      throw new PayloadTooLargeException({
        code: ERROR_CODES.PAYLOAD_TOO_LARGE,
        message: MESSAGES.FILE_TOO_LARGE,
      });
    }
    if (
      file.originalname.length > 255 ||
      /[\\/]/.test(file.originalname) ||
      Array.from(file.originalname).some((char) => char.charCodeAt(0) < 32) ||
      file.size !== file.buffer.length
    )
      throw this.badRequest(MESSAGES.FILE_NAME_INVALID);
    const originalExtension = extname(file.originalname ?? '')
      .replace(/^\./, '')
      .toLowerCase();
    const normalizedExtension = originalExtension === 'jpeg' ? 'jpg' : originalExtension;

    if (
      !originalExtension ||
      (!upload.allowedExtensions.includes(originalExtension) &&
        !upload.allowedExtensions.includes(normalizedExtension))
    ) {
      throw this.badRequest(MESSAGES.FILE_EXTENSION_NOT_ALLOWED);
    }

    if (!upload.allowedMimeTypes.includes(file.mimetype)) {
      throw this.badRequest(MESSAGES.FILE_TYPE_NOT_ALLOWED);
    }

    const detected = await fileTypeFromBuffer(file.buffer);
    if (!detected) {
      throw this.badRequest(MESSAGES.FILE_CONTENT_MISMATCH);
    }

    if (!upload.allowedMimeTypes.includes(detected.mime)) {
      throw this.badRequest(MESSAGES.FILE_TYPE_NOT_ALLOWED);
    }

    if (detected.ext !== normalizedExtension || detected.mime !== file.mimetype) {
      throw this.badRequest(MESSAGES.FILE_CONTENT_MISMATCH);
    }

    return { mimeType: detected.mime, extension: detected.ext };
  }

  private badRequest(message: string): BadRequestException {
    return new BadRequestException({
      code: ERROR_CODES.BAD_REQUEST,
      message,
    });
  }
}
