import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, ValidateIf, IsString, IsUUID, Length } from 'class-validator';

import { UserStatus } from '@/generated/prisma/enums';
import { IsIranianNationalCode } from '@common/validators/is-iranian-national-code.validator';
import { IsIranianPhone } from '@common/validators/is-iranian-phone.validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CreateUserDto {
  @ApiProperty({ example: 'علی', minLength: 2, maxLength: 120 })
  @Transform(trim)
  @IsString()
  @Length(2, 120)
  firstName!: string;

  @ApiProperty({ example: 'رضایی', minLength: 2, maxLength: 120 })
  @Transform(trim)
  @IsString()
  @Length(2, 120)
  lastName!: string;

  @ApiProperty({ example: '0012345679', description: 'کد ملی ۱۰ رقمی' })
  @IsIranianNationalCode()
  nationalCode!: string;

  @ApiProperty({ example: '09121234567', description: 'شماره تلفن همراه' })
  @IsIranianPhone()
  phone!: string;

  @ApiProperty({ format: 'uuid', description: 'شناسه نقش' })
  @IsUUID('all')
  roleId!: string;

  @ApiPropertyOptional({ enum: UserStatus, default: UserStatus.ACTIVE })
  @ValidateIf((_o, value: unknown) => value !== undefined)
  @IsEnum(UserStatus)
  status?: UserStatus;
}
