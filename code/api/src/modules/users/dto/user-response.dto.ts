import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PaginationMetaDto } from '@common/dto/pagination-meta.dto';
import { SuccessEnvelopeDto } from '@common/dto/success-envelope.dto';
import { UserStatus } from '@/generated/prisma/enums';
import { PersonResponseDto } from '@modules/persons/dto/person-response.dto';

export class UserRoleSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'کاربر' })
  name!: string;

  @ApiProperty({ example: 'user' })
  slug!: string;
}

export class UserAvatarDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  url!: string;

  @ApiProperty({ example: 'image/png' })
  mimeType!: string;

  @ApiProperty({
    example: 204800,
    oneOf: [{ type: 'integer' }, { type: 'string', pattern: '^\\d+$' }],
  })
  size!: number | string;
}

export class UserResponseDto {
  @ApiProperty({
    type: PersonResponseDto,
    description: 'هویت کامل واقعی از منبع مشترک Person؛ نام‌های مسطح برای سازگاری حفظ می‌شوند',
  })
  person!: PersonResponseDto;
  @ApiProperty({ description: 'آیا کاربر قبلاً رمز عبور تنظیم کرده است؟', example: false })
  hasPassword!: boolean;
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'علی' })
  firstName!: string;

  @ApiProperty({ example: 'رضایی' })
  lastName!: string;

  @ApiProperty({ example: '001****679', description: 'کد ملی ماسک‌شده' })
  nationalCode!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '0912***4567',
    description: 'تلفن ماسک‌شده',
  })
  phone!: string | null;

  @ApiProperty({ enum: UserStatus })
  status!: UserStatus;

  @ApiProperty({
    type: [UserRoleSummaryDto],
    description: 'نقش‌های تخصیص‌یافته قابل استفاده؛ نقش فعال فقط به نشست مربوط است.',
  })
  roles!: UserRoleSummaryDto[];

  @ApiPropertyOptional({ type: UserAvatarDto, nullable: true })
  avatar!: UserAvatarDto | null;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;

  @ApiPropertyOptional({ nullable: true, description: 'زمان حذف نرم' })
  deletedAt!: string | null;
}

export class UserListResponseDto {
  @ApiProperty({ type: [UserResponseDto] })
  items!: UserResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}

export class UserResponseEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: UserResponseDto })
  data!: UserResponseDto;
}

export class UserListResponseEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: UserListResponseDto })
  data!: UserListResponseDto;
}
