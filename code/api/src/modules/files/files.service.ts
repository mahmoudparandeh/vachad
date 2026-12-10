import { randomUUID } from 'node:crypto';

import { ForbiddenException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import { PERMISSIONS } from '@common/constants/rbac.constants';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import type { AppConfig } from '@config/configuration';
import { FileVisibility } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';
import { PermissionResolver } from '@modules/rbac/permission-resolver.service';
import { FileValidationService } from './file-validation.service';
import type { FileResponseDto } from './dto/file-response.dto';
import { STORAGE_PROVIDER, type StorageProvider } from './storage/storage-provider.interface';

export interface FileLike {
  id: string;
  originalName: string;
  filename: string;
  mimeType: string;
  extension: string;
  size: bigint;
  storagePath: string;
  visibility: FileVisibility;
  ownerId: string | null;
  createdAt: Date;
}

/**
 * A public filename is one randomized stored filename. It must be a single
 * path segment: no separators, no traversal, no null bytes and only a
 * whitelisted character set.
 */
const PUBLIC_FILENAME_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.[a-z0-9]{1,10}$/i;

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly validation: FileValidationService,
    private readonly permissionResolver: PermissionResolver,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  async upload(
    user: AuthenticatedUser,
    file: Express.Multer.File | undefined,
    visibility: FileVisibility = FileVisibility.PRIVATE,
  ): Promise<FileResponseDto> {
    const record = await this.persist(file, user.id, visibility);
    return this.toResponse(record);
  }

  /**
   * Validates the upload, writes it through the storage provider and creates
   * the database row. If the database insert fails the stored file is removed
   * (compensating action) so no orphan bytes are left behind.
   */
  async persist(
    file: Express.Multer.File | undefined,
    ownerId: string | null,
    visibility: FileVisibility,
  ): Promise<FileLike> {
    const validated = await this.validation.validate(file);
    const filename = `${randomUUID()}.${validated.extension}`;

    const saved = await this.storage.save({
      visibility,
      filename,
      buffer: (file as Express.Multer.File).buffer,
    });

    try {
      return await this.prisma.client.file.create({
        data: {
          originalName: (file as Express.Multer.File).originalname,
          filename,
          mimeType: validated.mimeType,
          extension: validated.extension,
          size: BigInt((file as Express.Multer.File).size),
          storagePath: saved.storagePath,
          visibility,
          ownerId,
        },
      });
    } catch (error) {
      await this.storage.remove(saved.storagePath);
      this.logger.warn('Removed stored file after a database failure (compensation)');
      throw error;
    }
  }

  /**
   * Soft deletes a file row. Ordinary deletion **never** touches the stored
   * bytes: only `deletedAt` is set, so the file can be restored. Access stops
   * immediately because every read path loads the database row first and
   * refuses rows whose `deletedAt` is set (the static handler is not used).
   */
  async remove(id: string): Promise<void> {
    const file = await this.getActiveFile(id);
    // The soft-delete extension turns this into `deletedAt = now()`.
    await this.prisma.client.file.delete({ where: { id: file.id } });
  }

  /** Compensation ONLY for an upload whose enclosing operation rolled back. */
  async compensateUpload(id: string): Promise<void> {
    const file = await this.prisma.base.file.findUnique({ where: { id } });
    if (!file) {
      return;
    }
    await this.storage.remove(file.storagePath);
    await this.prisma.base.file.delete({ where: { id } });
  }

  /**
   * Loads a public file by its randomized stored filename. The database row is
   * authoritative: private files, missing files and soft-deleted files all
   * return the same 404 so existence is not leaked.
   */
  async getPublicFileByFilename(filename: string): Promise<{ file: FileLike; buffer: Buffer }> {
    if (!this.isSafePublicFilename(filename)) {
      throw this.notFound();
    }

    const file = await this.prisma.client.file.findFirst({ where: { filename } });
    if (!file || file.visibility !== FileVisibility.PUBLIC) {
      throw this.notFound();
    }

    return { file, buffer: await this.storage.read(file.storagePath) };
  }

  /**
   * Files are readable by their owner or an active database grant of files.read.
   * The global guard authenticates; this service checks the specific resource.
   */
  async getPrivateFile(
    id: string,
    user: AuthenticatedUser,
  ): Promise<{ file: FileLike; buffer: Buffer }> {
    const file = await this.getActiveFile(id);

    const isOwner = file.ownerId !== null && file.ownerId === user.id;
    if (!isOwner) {
      const allowed = await this.permissionResolver.hasPermission(
        user.roleId,
        PERMISSIONS.FILES_READ,
      );
      if (!allowed) {
        throw new ForbiddenException({
          code: ERROR_CODES.FORBIDDEN,
          message: MESSAGES.FILE_ACCESS_DENIED,
        });
      }
    }

    return { file, buffer: await this.storage.read(file.storagePath) };
  }

  toResponse(file: FileLike): FileResponseDto {
    const app = this.configService.getOrThrow<AppConfig>('app');
    const base = `${app.url.replace(/\/$/, '')}/${app.apiPrefix}`;

    let url: string;
    if (file.visibility === FileVisibility.PUBLIC) {
      // Public bytes are served by the controller (which checks the database),
      // not by static middleware, so soft delete revokes the URL.
      url = `${base}/files/public/${file.filename}`;
    } else {
      url = `${base}/admin/files/private/${file.id}`;
    }

    return {
      id: file.id,
      originalName: file.originalName,
      filename: file.filename,
      mimeType: file.mimeType,
      extension: file.extension,
      size: file.size > BigInt(Number.MAX_SAFE_INTEGER) ? file.size.toString() : Number(file.size),
      visibility: file.visibility,
      ownerId: file.ownerId,
      url,
      createdAt: file.createdAt.toISOString(),
    };
  }

  private async getActiveFile(id: string): Promise<FileLike> {
    const file = await this.prisma.client.file.findUnique({ where: { id } });
    if (!file) {
      throw this.notFound();
    }
    return file;
  }

  private isSafePublicFilename(filename: string): boolean {
    return (
      typeof filename === 'string' &&
      filename.length > 0 &&
      filename.length <= 255 &&
      PUBLIC_FILENAME_PATTERN.test(filename) &&
      !filename.includes('..') &&
      !filename.includes('/') &&
      !filename.includes('\\') &&
      !filename.includes('\0')
    );
  }

  private notFound(): NotFoundException {
    return new NotFoundException({
      code: ERROR_CODES.NOT_FOUND,
      message: MESSAGES.FILE_NOT_FOUND,
    });
  }
}
