import { ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsString, IsUUID, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { PersonnelStatus } from '@/generated/prisma/enums';
import { PaginationQueryDto } from '@common/dto/pagination-query.dto';
import { PERSONNEL_STATUS_DESCRIPTION } from './personnel-write.dto';

export const PERSONNEL_SORT_KEYS = [
  'createdAt',
  'updatedAt',
  'personnelCode',
  'firstName',
  'lastName',
  'nationalCode',
] as const;
function normalizeDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (digit) =>
    String(digit.charCodeAt(0) - (digit >= '۰' ? 1776 : 1632)),
  );
}
export class PersonnelAllQueryDto {
  @ApiPropertyOptional({
    maxLength: 120,
    description: 'جستجو در کد ملی، نام، نام خانوادگی و کد پرسنلی',
  })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeDigits(value.trim()) : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ type: String, format: 'uuid', description: 'فیلتر شخص' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsUUID('all')
  personId?: string;
  @ApiPropertyOptional({ type: String, format: 'uuid', description: 'فیلتر شرکت' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsUUID('all')
  companyId?: string;
  @ApiPropertyOptional({ type: String, format: 'uuid', description: 'فیلتر شهر' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsUUID('all')
  cityId?: string;
  @ApiPropertyOptional({ type: String, format: 'uuid', description: 'فیلتر واحد' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsUUID('all')
  unitId?: string;
  @ApiPropertyOptional({ type: String, format: 'uuid', description: 'فیلتر سمت' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsUUID('all')
  positionId?: string;
  @ApiPropertyOptional({ type: String, format: 'uuid', description: 'فیلتر رشته' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsUUID('all')
  fieldId?: string;

  @ApiPropertyOptional({
    maxLength: 10,
    description: 'بخشی از کد ملی؛ ارقام فارسی نیز پذیرفته می‌شود',
  })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeDigits(value.trim()) : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(10)
  nationalCode?: string;
  @ApiPropertyOptional({ maxLength: 120, description: 'بخشی از نام، بدون حساسیت به بزرگی حروف' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  firstName?: string;
  @ApiPropertyOptional({ maxLength: 120, description: 'بخشی از نام خانوادگی' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  lastName?: string;
  @ApiPropertyOptional({ maxLength: 50, description: 'بخشی از کد پرسنلی' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  personnelCode?: string;
  @ApiPropertyOptional({ enum: PersonnelStatus, description: PERSONNEL_STATUS_DESCRIPTION })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsEnum(PersonnelStatus)
  status?: PersonnelStatus;
  @ApiPropertyOptional({
    enum: PersonnelStatus,
    description: `وضعیت مستقل سازمانی؛ ${PERSONNEL_STATUS_DESCRIPTION}`,
  })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsEnum(PersonnelStatus)
  organizationalStatus?: PersonnelStatus;
  @ApiPropertyOptional({
    enum: PERSONNEL_SORT_KEYS,
    default: 'createdAt',
    description: 'مرتب‌سازی پایدار؛ شناسه معیار دوم صعودی است',
  })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsIn(PERSONNEL_SORT_KEYS)
  sortBy?: (typeof PERSONNEL_SORT_KEYS)[number];
  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc', description: 'جهت مرتب‌سازی' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
export class PersonnelQueryDto extends IntersectionType(PersonnelAllQueryDto, PaginationQueryDto) {}
