import { ApiProperty } from '@nestjs/swagger';
import { CompanyType, PersonnelStatus } from '@/generated/prisma/enums';
import { PaginationMetaDto } from '@common/dto/pagination-meta.dto';
import { SuccessEnvelopeDto } from '@common/dto/success-envelope.dto';
import { PERSONNEL_STATUS_DESCRIPTION } from './personnel-write.dto';
import { PersonResponseDto } from '@modules/persons/dto/person-response.dto';

export class PersonnelReferenceDto {
  @ApiProperty({ format: 'uuid', description: 'شناسه مرجع' }) id!: string;
  @ApiProperty({ description: 'نام مرجع' }) name!: string;
}
export class PersonnelCompanyDto extends PersonnelReferenceDto {
  @ApiProperty({ enum: CompanyType, description: 'نوع شرکت' }) type!: CompanyType;
}
export class PersonnelPersonDto {
  @ApiProperty({ format: 'uuid', description: 'شناسه شخص' }) id!: string;
  @ApiProperty({ description: 'نام' }) firstName!: string;
  @ApiProperty({ description: 'نام خانوادگی' }) lastName!: string;
  @ApiProperty({
    type: String,
    example: '0012345679',
    description: 'کد ملی؛ فقط برای مدیر مجاز و بدون پوشاندن ارقام',
  })
  nationalCode!: string;
  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'شماره همراه؛ فقط برای مدیر مجاز',
  })
  phone!: string | null;
  @ApiProperty({ type: String, nullable: true, description: 'نام پدر' })
  fatherName!: PersonResponseDto['fatherName'];
  @ApiProperty({
    type: String,
    enum: ['MALE', 'FEMALE', 'OTHER', 'NOT_SPECIFIED'],
    nullable: true,
    description: 'جنسیت',
  })
  gender!: PersonResponseDto['gender'];
  @ApiProperty({ type: String, format: 'date', nullable: true, description: 'تاریخ تولد' })
  birthDate!: string | null;
}
export class PersonnelResponseDto {
  @ApiProperty({ format: 'uuid', description: 'شناسه پرونده پرسنلی' }) id!: string;
  @ApiProperty({ format: 'uuid', description: 'شناسه شخص' }) personId!: string;
  @ApiProperty({ format: 'uuid', description: 'شناسه شرکت' }) companyId!: string;
  @ApiProperty({ example: 'EMP-001', description: 'کد پرسنلی' }) personnelCode!: string;
  @ApiProperty({ type: String, format: 'uuid', nullable: true, description: 'شناسه شهر ذخیره‌شده' })
  cityId!: string | null;
  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'شناسه واحد ذخیره‌شده',
  })
  unitId!: string | null;
  @ApiProperty({ type: String, format: 'uuid', nullable: true, description: 'شناسه سمت ذخیره‌شده' })
  positionId!: string | null;
  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'شناسه رشته ذخیره‌شده',
  })
  fieldId!: string | null;
  @ApiProperty({ enum: PersonnelStatus, description: PERSONNEL_STATUS_DESCRIPTION })
  status!: PersonnelStatus;
  @ApiProperty({
    enum: PersonnelStatus,
    description: `مستقل از وضعیت پرسنلی؛ ${PERSONNEL_STATUS_DESCRIPTION}`,
  })
  organizationalStatus!: PersonnelStatus;
  @ApiProperty({ format: 'date-time', description: 'زمان ایجاد به UTC' }) createdAt!: string;
  @ApiProperty({ format: 'date-time', description: 'زمان آخرین ویرایش به UTC' }) updatedAt!: string;
  @ApiProperty({ type: PersonnelPersonDto, description: 'هویت شخص حذف‌نشده' })
  person!: PersonnelPersonDto;
  @ApiProperty({ type: PersonnelCompanyDto, description: 'شرکت حذف‌نشده، حتی اگر غیرفعال باشد' })
  company!: PersonnelCompanyDto;
  @ApiProperty({
    type: PersonnelReferenceDto,
    nullable: true,
    description: 'شهر؛ مرجع حذف‌شده نمایش داده نمی‌شود',
  })
  city!: PersonnelReferenceDto | null;
  @ApiProperty({
    type: PersonnelReferenceDto,
    nullable: true,
    description: 'واحد؛ ارتباط با مرجع غیرفعال حفظ می‌شود',
  })
  unit!: PersonnelReferenceDto | null;
  @ApiProperty({ type: PersonnelReferenceDto, nullable: true, description: 'سمت' })
  position!: PersonnelReferenceDto | null;
  @ApiProperty({ type: PersonnelReferenceDto, nullable: true, description: 'رشته' })
  field!: PersonnelReferenceDto | null;
}
export class PersonnelListDto {
  @ApiProperty({ type: [PersonnelResponseDto] }) items!: PersonnelResponseDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}
export class PersonnelEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: PersonnelResponseDto }) data!: PersonnelResponseDto;
}
export class PersonnelListEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: PersonnelListDto }) data!: PersonnelListDto;
}
export class PersonnelAllEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({
    type: [PersonnelResponseDto],
    description: 'تمام نتایج بدون صفحه‌بندی یا سقف پنهان',
  })
  data!: PersonnelResponseDto[];
}
