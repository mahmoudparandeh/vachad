import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, IsUUID, Matches, MaxLength, MinLength } from 'class-validator';

import { IsIranianNationalCode } from '@common/validators/is-iranian-national-code.validator';
import { normalizeNationalCode } from '@common/utils/national-code';

export class IdentifyDto {
  @ApiProperty({
    example: '0012345679',
    description: 'کد ملی با رقم کنترل معتبر؛ ارقام فارسی نیز پذیرفته می‌شود.',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeNationalCode(value) : value,
  )
  @IsIranianNationalCode()
  nationalCode!: string;
}

export class VerifyOtpDto extends IdentifyDto {
  @ApiProperty({
    example: '123456',
    description: 'کد پیامک؛ ۱۲۳۴۵۶ فقط در توسعه با mock معتبر است.',
  })
  @IsString()
  @Matches(/^\d{4,8}$/)
  code!: string;
}

export class PasswordLoginDto extends IdentifyDto {
  @ApiProperty({ minLength: 1, maxLength: 72, description: 'رمز عبور؛ سقف قطعی ۷۲ بایت UTF-8.' })
  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password!: string;
}

export class SetPasswordDto extends IdentifyDto {
  @ApiProperty({
    description: 'چالش یک‌بارمصرف حاصل از تأیید OTP همین عملیات',
    minLength: 43,
    maxLength: 43,
  })
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{43}$/)
  challenge!: string;

  @ApiProperty({
    minLength: 8,
    maxLength: 72,
    description: 'حداقل طبق PASSWORD_MIN_LENGTH؛ حداکثر ۷۲ بایت UTF-8.',
  })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;
}

export class RefreshDto {
  @ApiProperty({ description: 'توکن تازه‌سازی آخرین بار صادرشده برای همین نشست' })
  @IsString()
  @MinLength(20)
  @MaxLength(2048)
  refreshToken!: string;
}
export class SwitchRoleDto {
  @ApiProperty({
    format: 'uuid',
    description: 'شناسه نقش قابل استفاده و اختصاص‌یافته به همین حساب مدیر',
  })
  @IsUUID('all')
  roleId!: string;
}
export class SelectRoleDto extends SwitchRoleDto {
  @ApiProperty({
    minLength: 43,
    maxLength: 43,
    description: 'مجوز موقت و یک‌بارمصرف انتخاب نقش؛ توکن دسترسی یا نوسازی نیست.',
  })
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{43}$/)
  selectionToken!: string;
}
