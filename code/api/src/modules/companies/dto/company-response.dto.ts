import { ApiProperty } from '@nestjs/swagger';
import { CompanyType } from '@/generated/prisma/enums';
import { PaginationMetaDto } from '@common/dto/pagination-meta.dto';
import { SuccessEnvelopeDto } from '@common/dto/success-envelope.dto';

export class CompanyBasicDto {
  @ApiProperty({
    format: 'uuid',
    example: '01900000-0000-4000-8000-000000000001',
    description: 'شناسهٔ شرکت',
  })
  id!: string;
  @ApiProperty({ example: 'شرکت نمونه', description: 'نام شرکت' }) name!: string;
  @ApiProperty({ enum: CompanyType, example: 'TYPE_1', description: 'نوع شرکت' })
  type!: CompanyType;
  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description: 'شناسهٔ والد',
  })
  parentId!: string | null;
  @ApiProperty({ type: String, nullable: true, example: null, description: 'تلفن همراه شرکت' })
  phone!: string | null;
  @ApiProperty({ type: Boolean, example: true, description: 'وضعیت شرکت' }) status!: boolean;
  @ApiProperty({ format: 'date-time', description: 'زمان ایجاد به UTC' }) createdAt!: string;
  @ApiProperty({ format: 'date-time', description: 'زمان ویرایش به UTC' }) updatedAt!: string;
  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
    description: 'زمان حذف نرم؛ در نتایج عادی null',
  })
  deletedAt!: string | null;
}

/** Deliberately the identity-only subset of the existing authorized user response. */
export class CompanyRepresentativeDto {
  @ApiProperty({ format: 'uuid', description: 'شناسهٔ کاربر' }) id!: string;
  @ApiProperty({ example: 'علی', description: 'نام کاربر' }) firstName!: string;
  @ApiProperty({ example: 'رضایی', description: 'نام خانوادگی کاربر' }) lastName!: string;
}

export class CompanyResponseDto extends CompanyBasicDto {
  @ApiProperty({
    type: CompanyBasicDto,
    nullable: true,
    description: 'اطلاعات پایهٔ والد حذف‌نشده؛ بدون والد بازگشتی، فرزندان یا نمایندگان',
  })
  parent!: CompanyBasicDto | null;
  @ApiProperty({
    type: [CompanyRepresentativeDto],
    description: 'نمایندگان حذف‌نشده از پیوندهای حذف‌نشده؛ فقط شناسه و نام، بدون اطلاعات محرمانه',
  })
  representatives!: CompanyRepresentativeDto[];
}
export class CompanyListDto {
  @ApiProperty({ type: [CompanyResponseDto], description: 'شرکت‌های همان صفحه به صورت تخت' })
  items!: CompanyResponseDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}
export class CompanyTypeBasedDto {
  @ApiProperty({
    type: [CompanyResponseDto],
    description: 'تمام شرکت‌های TYPE_1؛ همیشه حاضر، حتی خالی',
  })
  '1'!: CompanyResponseDto[];
  @ApiProperty({
    type: [CompanyResponseDto],
    description: 'تمام شرکت‌های TYPE_2؛ همیشه حاضر، حتی خالی',
  })
  '2'!: CompanyResponseDto[];
  @ApiProperty({
    type: [CompanyResponseDto],
    description: 'تمام شرکت‌های TYPE_3؛ همیشه حاضر، حتی خالی',
  })
  '3'!: CompanyResponseDto[];
  @ApiProperty({
    type: [CompanyResponseDto],
    description: 'تمام شرکت‌های TYPE_4؛ همیشه حاضر، حتی خالی',
  })
  '4'!: CompanyResponseDto[];
}
export class CompanyEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: CompanyResponseDto }) data!: CompanyResponseDto;
}
export class CompanyListEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: CompanyListDto }) data!: CompanyListDto;
}
export class CompanyAllEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({
    type: [CompanyResponseDto],
    description: 'آرایهٔ تخت و نامحدود نتایج؛ بدون items، meta یا children',
  })
  data!: CompanyResponseDto[];
}
export class CompanyTypeBasedEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: CompanyTypeBasedDto }) data!: CompanyTypeBasedDto;
}
