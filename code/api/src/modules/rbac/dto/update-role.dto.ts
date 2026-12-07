import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, Length, Matches, ValidateIf } from 'class-validator';

import { ROLE_SLUG_PATTERN } from './create-role.dto';

export class UpdateRoleDto {
  @ApiPropertyOptional({ description: 'true برای فعال‌سازی و false برای غیرفعال‌سازی نقش' })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsBoolean()
  status?: boolean;

  @ApiPropertyOptional({ example: 'پشتیبانی', minLength: 2, maxLength: 80 })
  @IsOptional()
  @IsString()
  @Length(2, 80)
  name?: string;

  @ApiPropertyOptional({ example: 'support', minLength: 2, maxLength: 80 })
  @IsOptional()
  @IsString()
  @Length(2, 80)
  @Matches(ROLE_SLUG_PATTERN, {
    message: 'slug must be lowercase letters, numbers and single hyphens',
  })
  slug?: string;

  @ApiPropertyOptional({ example: 'دسترسی به تیکت‌های پشتیبانی', maxLength: 255 })
  @IsOptional()
  @IsString()
  @Length(0, 255)
  description?: string;
}
