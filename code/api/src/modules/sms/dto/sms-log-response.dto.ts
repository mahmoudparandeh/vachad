import { ApiProperty } from '@nestjs/swagger';
import { SuccessEnvelopeDto } from '@common/dto/success-envelope.dto';
import { SmsCategory, SmsStatus } from '@/generated/prisma/enums';

export class SmsLogResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) batchId!: string;
  @ApiProperty({ format: 'uuid' }) requestedUserId!: string;
  @ApiProperty({ enum: SmsCategory }) category!: SmsCategory;
  @ApiProperty({ enum: SmsStatus }) status!: SmsStatus;
  @ApiProperty({ nullable: true, description: 'شماره برای رعایت حریم خصوصی ماسک شده است.', example: '0912****4567' }) phone!: string | null;
  @ApiProperty({ nullable: true, example: 'INVALID_PHONE' }) errorCode!: string | null;
  @ApiProperty({ description: 'تعداد تلاش‌های provider' }) attempts!: number;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
}

export class SmsLogListEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: [SmsLogResponseDto] }) data!: SmsLogResponseDto[];
}
