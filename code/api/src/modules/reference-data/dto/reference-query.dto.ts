import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '@common/utils/pagination';
import { explicitBoolean, normalizeReferenceName } from '../reference.utils';

/** Shared filters only: deliberately contains no pagination fields. */
export class ReferenceFiltersDto {
  @ApiPropertyOptional({
    description: 'جستجوی بخشی از نام؛ فاصله‌ها یکسان و بزرگی حروف نادیده گرفته می‌شود.',
    example: 'تهران',
    maxLength: 120,
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeReferenceName(value) : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({
    type: Boolean,
    description: 'فقط true یا false؛ false به معنای غیرفعال است.',
    example: false,
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Transform(({ value }: { value: unknown }) => explicitBoolean(value))
  @IsBoolean()
  status?: boolean;

  @ApiPropertyOptional({
    type: String,
    description:
      'UUID والد برای فرزندان مستقیم؛ رشتهٔ null برای ریشه‌ها؛ حذف پارامتر برای همهٔ سطوح.',
    example: 'null',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined && value !== 'null')
  @IsUUID('all')
  parentId?: string;

  @ApiPropertyOptional({
    type: Boolean,
    default: false,
    description:
      'ساخت جنگل فقط از نتایج فیلترشده/صفحه؛ فرزند با والد خارج از نتیجه، ریشهٔ نتیجه است.',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Transform(({ value }: { value: unknown }) => explicitBoolean(value))
  @IsBoolean()
  hierarchical?: boolean;

  @ApiPropertyOptional({
    enum: ['name', 'createdAt'],
    default: 'createdAt',
    description: 'مرتب‌سازی پایدار با شناسه به عنوان معیار دوم',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsIn(['name', 'createdAt'])
  sortBy?: 'name' | 'createdAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc', description: 'جهت مرتب‌سازی' })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}

export class ReferenceListQueryDto extends ReferenceFiltersDto {
  @ApiPropertyOptional({
    default: DEFAULT_PAGE,
    minimum: 1,
    description: 'شمارهٔ صفحهٔ رکوردها پیش از ساخت جنگل',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({
    default: DEFAULT_PAGE_SIZE,
    minimum: 1,
    maximum: MAX_PAGE_SIZE,
    description: 'حداکثر تعداد رکورد، شامل فرزندان داخل صفحه',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  limit?: number;
}
