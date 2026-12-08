import { Transform } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsEnum, IsNotEmpty, IsString, IsUUID, MaxLength, ValidateIf } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SmsAccountType, SmsCategory } from '@/generated/prisma/enums';

export class SendSmsDto {
  @ApiProperty({ type: [String], format: 'uuid', minItems: 1, maxItems: 100, uniqueItems: true, description: 'شناسهٔ حساب‌های حذف‌نشده؛ شماره فقط از شخص مرتبط خوانده می‌شود. نتیجهٔ هر گیرنده مستقل است.', example: ['6b9f68cb-b162-49e5-b05c-c64b04dcddc3'] })
  @IsArray({ message: 'شناسهٔ کاربران باید آرایه باشد.' })
  @ArrayMinSize(1, { message: 'حداقل یک گیرنده لازم است.' })
  @ArrayMaxSize(100, { message: 'حداکثر صد گیرنده در هر درخواست مجاز است.' })
  @ArrayUnique({ message: 'شناسهٔ تکراری گیرنده مجاز نیست.' })
  @IsUUID('4', { each: true, message: 'شناسهٔ هر گیرنده باید معتبر باشد.' })
  userIds!: string[];

  @ApiProperty({ description: 'متن پیامک؛ فقط هنگام ارسال در حافظه است و هرگز در لاگ یا پایگاه داده ذخیره نمی‌شود.', minLength: 1, maxLength: 1800, example: 'ورود شما به مجموعه ثبت شد.' })
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsString({ message: 'متن پیامک باید رشته باشد.' })
  @IsNotEmpty({ message: 'متن پیامک الزامی است.' })
  @MaxLength(1800, { message: 'متن پیامک حداکثر هزار و هشتصد نویسه است.' })
  message!: string;

  @ApiProperty({ enum: SmsCategory, enumName: 'SmsCategory', description: 'دسته‌بندی الزامی پیامک: ورود، تغییر موبایل، ورود باشگاه، استخر، مرکز تفریحی یا اعلان سامانه.', example: SmsCategory.SYSTEM_NOTIFICATION })
  @IsEnum(SmsCategory, { message: 'دسته‌بندی پیامک معتبر و الزامی است.' })
  category!: SmsCategory;

  @ApiPropertyOptional({ enum: SmsAccountType, enumName: 'SmsAccountType', default: SmsAccountType.ADMIN, description: 'نوع حساب گیرندگان؛ شناسه‌های مدیر و وب‌سایت مستقل‌اند و جستجوی ضمنی بین دو نوع انجام نمی‌شود.', example: SmsAccountType.ADMIN })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsEnum(SmsAccountType, { message: 'نوع حساب گیرنده معتبر نیست.' })
  accountType?: SmsAccountType;
}

export class SmsHeadersDto {
  @ApiPropertyOptional({ name: 'idempotency-key', minLength: 8, maxLength: 128, description: 'کلید اختیاری یکتا برای همین درخواست؛ تکرار همان کلید نتیجهٔ ذخیره‌شده را بدون ارسال مجدد برمی‌گرداند.' })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsString({ message: 'کلید جلوگیری از تکرار باید رشته باشد.' })
  @MaxLength(128, { message: 'کلید جلوگیری از تکرار بیش از حد طولانی است.' })
  'idempotency-key'?: string;
}
