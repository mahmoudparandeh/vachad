import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, Length, ValidateIf } from 'class-validator';
import { explicitBoolean } from '@modules/reference-data/reference.utils';

import { PaginationQueryDto } from '@common/dto/pagination-query.dto';

const ROLE_SORT_FIELDS = ['name', 'slug', 'createdAt', 'updatedAt'] as const;

export class ListRolesQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ type: Boolean, description: 'فیلتر وضعیت نقش؛ فقط true یا false' })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Transform(({ value }: { value: unknown }) => explicitBoolean(value))
  @IsBoolean()
  status?: boolean;

  @ApiPropertyOptional({ description: 'جستجو در نام و نامک نقش' })
  @IsOptional()
  @IsString()
  @Length(1, 80)
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  search?: string;

  @ApiPropertyOptional({ enum: ROLE_SORT_FIELDS, default: 'createdAt' })
  @IsOptional()
  @IsIn(ROLE_SORT_FIELDS)
  sortBy?: (typeof ROLE_SORT_FIELDS)[number];

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
