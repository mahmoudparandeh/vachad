import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PaginationMetaDto } from '@common/dto/pagination-meta.dto';
import { SuccessEnvelopeDto } from '@common/dto/success-envelope.dto';
import { PermissionResponseDto } from './permission-response.dto';

export class RoleResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'مدیر' })
  name!: string;

  @ApiProperty({ example: 'admin' })
  slug!: string;

  @ApiProperty({ example: true, description: 'فعال یا غیرفعال بودن نقش برای ورود و دسترسی' })
  status!: boolean;

  @ApiPropertyOptional({ example: 'مدیریت کاربران و فایل‌ها', nullable: true })
  description!: string | null;

  @ApiProperty({ example: false, description: 'نقش سیستمی قابل حذف یا تغییر نامک نیست' })
  isSystem!: boolean;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}

export class RoleDetailResponseDto extends RoleResponseDto {
  @ApiProperty({ type: [PermissionResponseDto] })
  permissions!: PermissionResponseDto[];
}

export class RoleListResponseDto {
  @ApiProperty({ type: [RoleResponseDto] })
  items!: RoleResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}

export class RolePermissionsResponseDto {
  @ApiProperty({ format: 'uuid' })
  roleId!: string;

  @ApiProperty({ type: [PermissionResponseDto] })
  permissions!: PermissionResponseDto[];
}

export class RoleResponseEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: RoleResponseDto })
  data!: RoleResponseDto;
}

export class RoleDetailResponseEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: RoleDetailResponseDto })
  data!: RoleDetailResponseDto;
}

export class RoleListResponseEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: RoleListResponseDto })
  data!: RoleListResponseDto;
}

export class RolePermissionsResponseEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: RolePermissionsResponseDto })
  data!: RolePermissionsResponseDto;
}
