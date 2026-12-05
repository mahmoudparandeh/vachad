import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length, Matches } from 'class-validator';

export const ROLE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class CreateRoleDto {
  @ApiProperty({ example: 'پشتیبانی', minLength: 2, maxLength: 80 })
  @IsString()
  @Length(2, 80)
  name!: string;

  @ApiProperty({ example: 'support', minLength: 2, maxLength: 80 })
  @IsString()
  @Length(2, 80)
  @Matches(ROLE_SLUG_PATTERN, {
    message: 'slug must be lowercase letters, numbers and single hyphens',
  })
  slug!: string;

  @ApiPropertyOptional({ example: 'دسترسی به تیکت‌های پشتیبانی', maxLength: 255 })
  @IsOptional()
  @IsString()
  @Length(0, 255)
  description?: string;
}
