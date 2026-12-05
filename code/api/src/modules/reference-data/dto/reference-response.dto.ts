import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationMetaDto } from '@common/dto/pagination-meta.dto';
import { SuccessEnvelopeDto } from '@common/dto/success-envelope.dto';

export class ReferenceResponseDto {
  @ApiProperty({ format: 'uuid', description: 'شناسهٔ رکورد' })
  id!: string;

  @ApiProperty({ example: 'تهران', description: 'نام یکسان‌شده' })
  name!: string;

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'شناسهٔ والد؛ هیچ رابطه یا محتوای والد در پاسخ وارد نمی‌شود.',
  })
  parentId!: string | null;

  @ApiProperty({ type: Boolean, example: true, description: 'وضعیت فعال بودن' })
  status!: boolean;

  @ApiProperty({ format: 'date-time', description: 'زمان ایجاد به UTC' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time', description: 'زمان آخرین ویرایش به UTC' })
  updatedAt!: string;

  @ApiPropertyOptional({
    type: () => [ReferenceResponseDto],
    description: 'فقط با hierarchical=true؛ فرزندان داخل همان نتیجه، با عمق دلخواه',
  })
  children?: ReferenceResponseDto[];
}

export class ReferenceListResponseDto {
  @ApiProperty({ type: [ReferenceResponseDto], description: 'رکوردها یا ریشه‌های جنگل همان صفحه' })
  items!: ReferenceResponseDto[];

  @ApiProperty({
    type: PaginationMetaDto,
    description: 'شمارش کل رکوردهای منطبق پیش از صفحه‌بندی/ساخت جنگل',
  })
  meta!: PaginationMetaDto;
}

export class ReferenceAllResponseDto {
  @ApiProperty({
    type: [ReferenceResponseDto],
    description: 'تمام نتایج؛ هیچ صفحه‌بندی یا محدودیت تعداد اعمال نمی‌شود.',
  })
  items!: ReferenceResponseDto[];
}

export class ReferenceResponseEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: ReferenceResponseDto })
  data!: ReferenceResponseDto;
}

export class ReferenceListResponseEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: ReferenceListResponseDto })
  data!: ReferenceListResponseDto;
}

export class ReferenceAllResponseEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: ReferenceAllResponseDto })
  data!: ReferenceAllResponseDto;
}
