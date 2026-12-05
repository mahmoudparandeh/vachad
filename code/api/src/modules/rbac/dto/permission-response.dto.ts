import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PaginationMetaDto } from '@common/dto/pagination-meta.dto';
import { SuccessEnvelopeDto } from '@common/dto/success-envelope.dto';

export class PermissionResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'مشاهده کاربران' })
  name!: string;

  @ApiProperty({ example: 'users.read' })
  slug!: string;

  @ApiPropertyOptional({ example: 'مشاهده فهرست و جزئیات کاربران', nullable: true })
  description!: string | null;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}

export class PermissionListResponseDto {
  @ApiProperty({ type: [PermissionResponseDto] })
  items!: PermissionResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}

export class PermissionListResponseEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: PermissionListResponseDto })
  data!: PermissionListResponseDto;
}
