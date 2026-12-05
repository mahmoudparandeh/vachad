import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, Length } from 'class-validator';

import { PaginationQueryDto } from '@common/dto/pagination-query.dto';

export class ListPermissionsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'جستجو در نام و نامک دسترسی' })
  @IsOptional()
  @IsString()
  @Length(1, 120)
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  search?: string;
}
