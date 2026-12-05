import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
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
import { CompanyType } from '@/generated/prisma/enums';
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '@common/utils/pagination';
import { explicitBoolean, normalizeReferenceName } from '@modules/reference-data/reference.utils';

export class CompanyAllQueryDto {
  @ApiPropertyOptional({
    description: 'جستجوی بخشی از نام با یکسان‌سازی فاصله‌ها و بدون حساسیت به بزرگی حروف',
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

  @ApiPropertyOptional({ enum: CompanyType, description: 'فقط شرکت‌های این نوع' })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsEnum(CompanyType)
  type?: CompanyType;

  @ApiPropertyOptional({ type: Boolean, description: 'فقط رشتهٔ true یا false', example: false })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Transform(({ value }: { value: unknown }) => explicitBoolean(value))
  @IsBoolean()
  status?: boolean;

  @ApiPropertyOptional({
    type: String,
    description: 'UUID والد برای فرزندان مستقیم؛ رشتهٔ null برای ریشه‌ها؛ حذف برای همهٔ سطوح',
    example: 'null',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined && value !== 'null')
  @IsUUID('all')
  parentId?: string;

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

export class CompanyQueryDto extends CompanyAllQueryDto {
  @ApiPropertyOptional({ default: DEFAULT_PAGE, minimum: 1, description: 'شمارهٔ صفحه' })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({
    default: DEFAULT_PAGE_SIZE,
    minimum: 1,
    maximum: MAX_PAGE_SIZE,
    description: 'تعداد رکورد در صفحه',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  limit?: number;
}
