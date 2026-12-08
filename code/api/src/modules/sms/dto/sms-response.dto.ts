import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SuccessEnvelopeDto } from '@common/dto/success-envelope.dto';
import { SmsStatus } from '@/generated/prisma/enums';

export class SmsRecipientResultDto {
  @ApiProperty({ format: 'uuid', description: 'شناسهٔ حساب درخواست‌شده' })
  userId!: string;
  @ApiProperty({ format: 'uuid', description: 'شناسهٔ سابقهٔ پیامک' })
  logId!: string;
  @ApiProperty({ enum: SmsStatus, enumName: 'SmsStatus', description: 'SENT فقط پذیرش درگاه است؛ UNKNOWN یا SENDING ممکن است پذیرفته شده باشد و نباید خودکار تکرار شود.' })
  status!: SmsStatus;
  @ApiProperty({ nullable: true, type: String, description: 'کد امن و ثابت نتیجه؛ متن خام درگاه برگردانده نمی‌شود.', example: null })
  errorCode!: string | null;
  @ApiProperty({ description: 'توضیح فارسی نتیجهٔ همین گیرنده', example: 'پیامک توسط درگاه پذیرفته شد؛ تحویل به گوشی تأیید نشده است.' })
  message!: string;
  @ApiProperty({ description: 'تعداد تلاش‌های ثبت‌شده', example: 1 })
  attempts!: number;
  @ApiPropertyOptional({ type: String, nullable: true, description: 'نام ارائه‌دهندهٔ آخرین تلاش', example: 'kavenegar' })
  provider!: string | null;
  @ApiPropertyOptional({ type: String, nullable: true, description: 'شناسهٔ پذیرش درگاه؛ رسید تحویل نیست.', example: '8792343' })
  providerMessageId!: string | null;
}

export class SmsSendResultDto {
  @ApiProperty({ format: 'uuid', description: 'شناسهٔ پایدار درخواست گروهی' })
  batchId!: string;
  @ApiProperty({ description: 'آیا پاسخ از سابقهٔ همان کلید بازخوانی شده است؟', example: false })
  replayed!: boolean;
  @ApiProperty({ enum: ['COMPLETED', 'PROCESSING', 'INTERRUPTED'], description: 'وضعیت پردازش درخواست؛ درخواست قطع‌شده هرگز خودکار ادامه پیدا نمی‌کند.', example: 'COMPLETED' })
  state!: 'COMPLETED' | 'PROCESSING' | 'INTERRUPTED';
  @ApiProperty({ description: 'تعداد کل گیرندگان', example: 2 })
  total!: number;
  @ApiProperty({ description: 'تعداد پذیرش‌های قطعی درگاه', example: 1 })
  accepted!: number;
  @ApiProperty({ description: 'تعداد رد یا خطای قطعی', example: 1 })
  failed!: number;
  @ApiProperty({ description: 'تعداد نتایج نامطمئن یا در حال ارسال', example: 0 })
  uncertain!: number;
  @ApiProperty({ description: 'تعداد گیرندگان کنارگذاشته‌شده', example: 0 })
  skipped!: number;
  @ApiProperty({ description: 'آیا بخشی از گیرندگان پذیرفته شده و بخشی پذیرفته نشده‌اند؟', example: true })
  partialSuccess!: boolean;
  @ApiProperty({ type: [SmsRecipientResultDto], description: 'نتیجهٔ همهٔ گیرندگان به ترتیب ورودی' })
  results!: SmsRecipientResultDto[];
}

export class SmsSendEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: SmsSendResultDto, description: 'موفقیت پوش پاسخ فقط به معنای پردازش درخواست است؛ نتیجهٔ ارسال هر گیرنده در این داده است.' })
  data!: SmsSendResultDto;
}
