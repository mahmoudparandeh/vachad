import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

import { FileVisibility } from '@/generated/prisma/enums';

export class UploadFileDto {
  @ApiPropertyOptional({
    enum: FileVisibility,
    default: FileVisibility.PRIVATE,
    description: 'فایل عمومی بدون احراز هویت قابل دریافت است.',
  })
  @IsOptional()
  @IsEnum(FileVisibility)
  visibility?: FileVisibility;
}
