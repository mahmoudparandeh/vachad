import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';

import { PERMISSIONS } from '@common/constants/rbac.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { Public } from '@common/decorators/public.decorator';
import {
  AuthenticatedOnly,
  RequirePermissions,
} from '@common/decorators/require-permissions.decorator';
import { ApiErrorResponseDto } from '@common/dto/api-error-response.dto';
import { MessageEnvelopeDto } from '@common/dto/success-envelope.dto';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { FileVisibility } from '@/generated/prisma/enums';
import { FileResponseEnvelopeDto } from './dto/file-response.dto';
import { UploadFileDto } from './dto/upload-file.dto';
import { FilesService, type FileLike } from './files.service';
import { ApiErrors } from '@common/decorators/api-errors.decorator';

const BINARY_RESPONSE_CONTENT = Object.fromEntries(
  ['application/octet-stream', 'image/png', 'image/jpeg', 'image/webp', 'application/pdf'].map(
    (mime) => [mime, { schema: { type: 'string', format: 'binary' } as const }],
  ),
);

function sendFile(response: Response, file: FileLike, buffer: Buffer, cacheControl: string): void {
  response.setHeader('Content-Type', file.mimeType);
  response.setHeader(
    'Content-Disposition',
    `inline; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
  );
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Cache-Control', cacheControl);
  response.setHeader('Content-Length', buffer.byteLength);
  response.send(buffer);
}

@ApiTags('فایل‌ها')
@Controller('admin/files')
@ApiErrors()
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post()
  @ApiBearerAuth('access-token')
  @RequirePermissions(PERMISSIONS.FILES_UPLOAD)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'بارگذاری فایل' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
        visibility: { type: 'string', enum: [FileVisibility.PUBLIC, FileVisibility.PRIVATE] },
      },
    },
  })
  @ApiCreatedResponse({ type: FileResponseEnvelopeDto })
  @ApiResponse({
    status: 400,
    description: 'فایل نامعتبر، نوع یا پسوند غیرمجاز، یا محتوا ناسازگار است.',
    type: ApiErrorResponseDto,
  })
  @ApiResponse({
    status: 413,
    description: 'حجم فایل بیش از حد مجاز است.',
    type: ApiErrorResponseDto,
  })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async upload(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: UploadFileDto,
  ) {
    return this.filesService.upload(user, file, dto.visibility);
  }

  @ApiBearerAuth('access-token')
  @AuthenticatedOnly()
  @Get('private/:id')
  @ApiOperation({ summary: 'دریافت فایل خصوصی (مالک یا دارنده دسترسی files.read)' })
  @ApiOkResponse({
    description: 'محتوای باینری فایل با نوع ذخیره‌شده',
    content: BINARY_RESPONSE_CONTENT,
  })
  @ApiNotFoundResponse({ description: 'فایل یافت نشد.', type: ApiErrorResponseDto })
  @ApiResponse({ status: 403, description: 'دسترسی به فایل مجاز نیست.', type: ApiErrorResponseDto })
  async servePrivate(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Res() response: Response,
  ): Promise<void> {
    const { file, buffer } = await this.filesService.getPrivateFile(id, user);
    sendFile(response, file, buffer, 'private, no-store');
  }

  @Delete(':id')
  @ApiBearerAuth('access-token')
  @RequirePermissions(PERMISSIONS.FILES_DELETE)
  @ApiOperation({ summary: 'حذف نرم فایل (بایت‌ها حفظ می‌شوند)' })
  @ApiOkResponse({ type: MessageEnvelopeDto })
  @ApiNotFoundResponse({ description: 'فایل یافت نشد.', type: ApiErrorResponseDto })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.filesService.remove(id);
    return undefined;
  }
}

@ApiTags('فایل‌ها')
@Controller('files')
@ApiErrors()
export class PublicFilesController {
  constructor(private readonly filesService: FilesService) {}

  @Public()
  @Get('public/:filename')
  @ApiOperation({ summary: 'دریافت فایل عمومی با نام ذخیره‌شده' })
  @ApiOkResponse({
    description: 'محتوای باینری فایل با نوع ذخیره‌شده',
    content: BINARY_RESPONSE_CONTENT,
  })
  @ApiNotFoundResponse({ description: 'فایل عمومی یافت نشد.', type: ApiErrorResponseDto })
  async servePublic(@Param('filename') filename: string, @Res() response: Response): Promise<void> {
    const { file, buffer } = await this.filesService.getPublicFileByFilename(filename);
    sendFile(response, file, buffer, 'no-store');
  }
}
