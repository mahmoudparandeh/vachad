import { ApiProperty, ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsString, IsUUID, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { CompanionRelationship } from '@/generated/prisma/enums';
import { PaginationQueryDto } from '@common/dto/pagination-query.dto';
import { COMPANION_RELATIONSHIP_DESCRIPTION } from './companion-write.dto';

export const COMPANION_SORT_KEYS = [
  'createdAt',
  'updatedAt',
  'firstName',
  'lastName',
  'nationalCode',
  'relationship',
] as const;
function digits(value: string): string {
  return value
    .trim()
    .replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) - (digit >= '۰' ? 1776 : 1632)));
}
export class CompanionFiltersDto {
  @ApiPropertyOptional({ type: String, format: 'uuid', description: 'فیلتر شخص همراه' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsUUID('all')
  personId?: string;
  @ApiPropertyOptional({ type: String, format: 'uuid', description: 'فیلتر شهر' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsUUID('all')
  cityId?: string;
  @ApiPropertyOptional({
    enum: CompanionRelationship,
    description: COMPANION_RELATIONSHIP_DESCRIPTION,
  })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsEnum(CompanionRelationship)
  relationship?: CompanionRelationship;
  @ApiPropertyOptional({
    maxLength: 120,
    description: 'جستجو فقط در کد ملی، نام و نام خانوادگی شخص همراه',
  })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? digits(value) : value))
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  search?: string;
  @ApiPropertyOptional({ maxLength: 10, description: 'بخشی از کد ملی شخص همراه' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? digits(value) : value))
  @IsString()
  @MinLength(1)
  @MaxLength(10)
  nationalCode?: string;
  @ApiPropertyOptional({ maxLength: 120, description: 'بخشی از نام شخص همراه' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  firstName?: string;
  @ApiPropertyOptional({ maxLength: 120, description: 'بخشی از نام خانوادگی شخص همراه' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  lastName?: string;
  @ApiPropertyOptional({
    enum: COMPANION_SORT_KEYS,
    default: 'createdAt',
    description: 'مرتب‌سازی مجاز؛ معیار دوم شناسه صعودی',
  })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsIn(COMPANION_SORT_KEYS)
  sortBy?: (typeof COMPANION_SORT_KEYS)[number];
  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc', description: 'جهت مرتب‌سازی' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
export class CompanionPageFiltersDto extends CompanionFiltersDto {
  @ApiPropertyOptional({ type: String, format: 'uuid', description: 'فیلتر پرونده پرسنلی والد' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsUUID('all')
  parentId?: string;
}
export class CompanionQueryDto extends IntersectionType(
  CompanionPageFiltersDto,
  PaginationQueryDto,
) {}
export class CompanionAllQueryDto extends CompanionFiltersDto {
  @ApiProperty({
    type: String,
    format: 'uuid',
    description: 'الزامی؛ شناسه پرونده پرسنلی موجود و حذف‌نشده. نبودن ۴۰۰ و ناموجود یا حذف‌شده ۴۰۴',
  })
  @IsUUID('all')
  parentId!: string;
}
