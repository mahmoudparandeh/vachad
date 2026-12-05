import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';

import { PaginationQueryDto } from '@common/dto/pagination-query.dto';

const ROLE_SORT_FIELDS = ['name', 'slug', 'createdAt', 'updatedAt'] as const;

export class ListRolesQueryDto extends PaginationQueryDto {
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
