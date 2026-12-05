import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length, Matches } from 'class-validator';

import { ROLE_SLUG_PATTERN } from './create-role.dto';

export class UpdateRoleDto {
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
