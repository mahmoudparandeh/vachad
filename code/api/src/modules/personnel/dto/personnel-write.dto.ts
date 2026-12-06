import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsObject,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { PersonnelStatus } from '@/generated/prisma/enums';
import { PersonInputDto, UpdatePersonInputDto } from '@modules/persons/dto/person-input.dto';

export const PERSONNEL_STATUS_DESCRIPTION =
  'UNDER_REVIEW: در حال بررسی؛ APPROVED: تایید شده؛ REJECTED: رد شده';

export class PersonnelOptionalDto {
  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description: 'شناسه شهر فعال و حذف‌نشده؛ null برای پاک کردن ارتباط',
  })
  @ValidateIf((_o, value: unknown) => value !== undefined && value !== null)
  @IsUUID('all')
  cityId?: string | null;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description: 'شناسه واحد فعال و حذف‌نشده؛ null برای پاک کردن ارتباط',
  })
  @ValidateIf((_o, value: unknown) => value !== undefined && value !== null)
  @IsUUID('all')
  unitId?: string | null;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description: 'شناسه سمت فعال و حذف‌نشده؛ null برای پاک کردن ارتباط',
  })
  @ValidateIf((_o, value: unknown) => value !== undefined && value !== null)
  @IsUUID('all')
  positionId?: string | null;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description: 'شناسه رشته فعال و حذف‌نشده؛ null برای پاک کردن ارتباط',
  })
  @ValidateIf((_o, value: unknown) => value !== undefined && value !== null)
  @IsUUID('all')
  fieldId?: string | null;

  @ApiPropertyOptional({
    enum: PersonnelStatus,
    default: PersonnelStatus.UNDER_REVIEW,
    description: `وضعیت پرسنلی مستقل؛ ${PERSONNEL_STATUS_DESCRIPTION}`,
  })
  @ValidateIf((_o, value: unknown) => value !== undefined)
  @IsEnum(PersonnelStatus)
  status?: PersonnelStatus;

  @ApiPropertyOptional({
    enum: PersonnelStatus,
    default: PersonnelStatus.UNDER_REVIEW,
    description: `وضعیت سازمانی مستقل؛ ${PERSONNEL_STATUS_DESCRIPTION}`,
  })
  @ValidateIf((_o, value: unknown) => value !== undefined)
  @IsEnum(PersonnelStatus)
  organizationalStatus?: PersonnelStatus;
}

export class PersonnelInputDto extends PersonnelOptionalDto {
  @ApiProperty({
    type: String,
    format: 'uuid',
    description: 'شناسه شرکت حذف‌نشده؛ فعال بودن شرکت الزامی نیست',
  })
  @IsUUID('all')
  companyId!: string;

  @ApiProperty({
    minLength: 1,
    maxLength: 50,
    example: 'EMP-001',
    description: 'کد پرسنلی پس از حذف فاصله ابتدا و انتها؛ در هر شرکت یکتا، حتی پس از حذف نرم',
  })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  personnelCode!: string;
}

export class CreatePersonnelDto extends PersonnelInputDto {
  @ApiProperty({
    type: String,
    format: 'uuid',
    description: 'شناسه شخص موجود و حذف‌نشده؛ هویت جدید ایجاد یا ویرایش نمی‌شود',
  })
  @IsUUID('all')
  personId!: string;
}

// skipNullProperties=false: optional means omitted, not null, for required fields.
export class UpdatePersonnelDto extends PartialType(PersonnelInputDto, {
  skipNullProperties: false,
}) {}

export class CreateUnifiedPersonnelDto {
  @ApiProperty({ type: PersonInputDto, description: 'هویت؛ شخص موجود بدون تغییر استفاده می‌شود' })
  @IsObject()
  @ValidateNested()
  @Type(() => PersonInputDto)
  person!: PersonInputDto;
  @ApiProperty({ type: PersonnelInputDto, description: 'اطلاعات پرونده پرسنلی' })
  @IsObject()
  @ValidateNested()
  @Type(() => PersonnelInputDto)
  personnel!: PersonnelInputDto;
  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    description: 'در صورت ارسال باید با کد ملی همان شخص مطابقت داشته باشد',
  })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsUUID('all')
  personId?: string;
}
export class UpdateUnifiedPersonnelDto {
  @ApiPropertyOptional({
    type: UpdatePersonInputDto,
    description: 'ویرایش هویت مشترک؛ نیازمند persons.update',
  })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => UpdatePersonInputDto)
  person?: UpdatePersonInputDto;
  @ApiPropertyOptional({ type: UpdatePersonnelDto, description: 'ویرایش مستقل پرونده' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => UpdatePersonnelDto)
  personnel?: UpdatePersonnelDto;
}
