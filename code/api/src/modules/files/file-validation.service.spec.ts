import { BadRequestException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';

import type { UploadConfig } from '@config/configuration';
import { FileValidationService } from './file-validation.service';

const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(64),
]);

const JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
  0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
]);

const TEXT = Buffer.from('this is definitely not an image');

const uploadConfig = {
  maxFileSize: 1024,
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  allowedExtensions: ['jpg', 'jpeg', 'png', 'webp', 'pdf'],
} as UploadConfig;

function createService(): FileValidationService {
  const config = {
    getOrThrow: jest.fn().mockReturnValue(uploadConfig),
  } as unknown as ConfigService;
  return new FileValidationService(config);
}

function fakeFile(buffer: Buffer, originalname: string, mimetype: string): Express.Multer.File {
  return {
    originalname,
    mimetype,
    buffer,
    size: buffer.length,
  } as Express.Multer.File;
}

describe('FileValidationService', () => {
  const service = createService();

  it('accepts a PNG whose extension, MIME type and magic bytes agree', async () => {
    await expect(service.validate(fakeFile(PNG, 'avatar.png', 'image/png'))).resolves.toEqual({
      mimeType: 'image/png',
      extension: 'png',
    });
  });

  it('accepts .jpeg and normalises it to the detected jpg extension', async () => {
    await expect(service.validate(fakeFile(JPEG, 'photo.jpeg', 'image/jpeg'))).resolves.toEqual({
      mimeType: 'image/jpeg',
      extension: 'jpg',
    });
  });

  it('rejects a missing or empty file', async () => {
    await expect(service.validate(undefined)).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.validate(fakeFile(Buffer.alloc(0), 'empty.png', 'image/png')),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an extension that is not on the allow-list', async () => {
    await expect(service.validate(fakeFile(PNG, 'avatar.txt', 'image/png'))).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a declared MIME type that is not on the allow-list', async () => {
    await expect(service.validate(fakeFile(PNG, 'avatar.png', 'text/html'))).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects content that does not match any known file signature', async () => {
    await expect(
      service.validate(fakeFile(TEXT, 'avatar.png', 'image/png')),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects content whose detected type disagrees with the extension', async () => {
    await expect(
      service.validate(fakeFile(PNG, 'avatar.jpg', 'image/jpeg')),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a declared MIME that is allowed but disagrees with the actual bytes', async () => {
    await expect(
      service.validate(fakeFile(PNG, 'avatar.png', 'application/pdf')),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects oversized input even outside the HTTP interceptor', async () => {
    await expect(
      service.validate(
        fakeFile(Buffer.concat([PNG, Buffer.alloc(2048)]), 'avatar.png', 'image/png'),
      ),
    ).rejects.toThrow();
  });
});
