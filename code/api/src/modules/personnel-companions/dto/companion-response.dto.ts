import { ApiProperty } from '@nestjs/swagger';
import { CompanionRelationship } from '@/generated/prisma/enums';
import { SuccessEnvelopeDto } from '@common/dto/success-envelope.dto';
import { PaginationMetaDto } from '@common/dto/pagination-meta.dto';
import {
  PersonnelPersonDto,
  PersonnelReferenceDto,
} from '@modules/personnel/dto/personnel-response.dto';
import { COMPANION_RELATIONSHIP_DESCRIPTION } from './companion-write.dto';

export class CompanionPersonDto extends PersonnelPersonDto {}
export class CompanionParentDto {
  @ApiProperty({ format: 'uuid', description: 'شناسه پرونده پرسنلی والد' }) id!: string;
  @ApiProperty({ description: 'کد پرسنلی والد' }) personnelCode!: string;
  @ApiProperty({ format: 'uuid', description: 'شناسه شرکت والد' }) companyId!: string;
}
export class CompanionResponseDto {
  @ApiProperty({ format: 'uuid', description: 'شناسه همراه' }) id!: string;
  @ApiProperty({ format: 'uuid', description: 'شناسه پرونده والد، نه شناسه شخص' })
  parentId!: string;
  @ApiProperty({ format: 'uuid', description: 'شناسه شخص همراه' }) personId!: string;
  @ApiProperty({ type: String, format: 'uuid', nullable: true, description: 'شناسه ذخیره‌شده شهر' })
  cityId!: string | null;
  @ApiProperty({ enum: CompanionRelationship, description: COMPANION_RELATIONSHIP_DESCRIPTION })
  relationship!: CompanionRelationship;
  @ApiProperty({ format: 'date-time', description: 'زمان ایجاد به UTC' }) createdAt!: string;
  @ApiProperty({ format: 'date-time', description: 'زمان ویرایش به UTC' }) updatedAt!: string;
  @ApiProperty({
    type: CompanionPersonDto,
    description: 'اطلاعات هویتی فقط برای مدیر دارای مجوز؛ بدون پوشاندن کد ملی و تلفن',
  })
  person!: CompanionPersonDto;
  @ApiProperty({ type: CompanionParentDto, description: 'اطلاعات پایه پرونده والد' })
  parent!: CompanionParentDto;
  @ApiProperty({
    type: PersonnelReferenceDto,
    nullable: true,
    description: 'شهر؛ جزئیات شهر حذف‌شده null است',
  })
  city!: PersonnelReferenceDto | null;
}
export class CompanionListDto {
  @ApiProperty({ type: [CompanionResponseDto] }) items!: CompanionResponseDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}
export class CompanionEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: CompanionResponseDto }) data!: CompanionResponseDto;
}
export class CompanionListEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: CompanionListDto }) data!: CompanionListDto;
}
export class CompanionAllEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({
    type: [CompanionResponseDto],
    description: 'تمام همراهان والد الزامی؛ بدون سقف یا صفحه‌بندی',
  })
  data!: CompanionResponseDto[];
}
