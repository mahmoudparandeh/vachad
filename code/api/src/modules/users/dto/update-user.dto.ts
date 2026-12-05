import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, IsUUID, Length } from 'class-validator';

import { IsIranianNationalCode } from '@common/validators/is-iranian-national-code.validator';
import { IsIranianPhone } from '@common/validators/is-iranian-phone.validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/**
 * Allow-list for PATCH /users/:id. `password` and `status` are deliberately
 * absent: they have their own flows (stage 2 password setup and
 * PATCH /users/:id/status with session revocation).
 */
export class UpdateUserDto {
  @ApiPropertyOptional({
    description: 'حذف ارتباط آواتار؛ هم‌زمان با فایل جدید مجاز نیست.',
    type: Boolean,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  removeAvatar?: boolean;

  @ApiPropertyOptional({ minLength: 2, maxLength: 120 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(2, 120)
  firstName?: string;

  @ApiPropertyOptional({ minLength: 2, maxLength: 120 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(2, 120)
  lastName?: string;

  @ApiPropertyOptional({ example: '0012345679' })
  @IsOptional()
  @IsIranianNationalCode()
  nationalCode?: string;

  @ApiPropertyOptional({ example: '09121234567' })
  @IsOptional()
  @IsIranianPhone()
  phone?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('all')
  roleId?: string;
}
