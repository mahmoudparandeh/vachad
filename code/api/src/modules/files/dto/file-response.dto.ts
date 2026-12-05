import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { SuccessEnvelopeDto } from '@common/dto/success-envelope.dto';
import { FileVisibility } from '@/generated/prisma/enums';

export class FileResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'profile.png' })
  originalName!: string;

  @ApiProperty({ example: '0b1c6f0e-6f1c-4a0e-9d6a-2f6a0e9f8b7c.png' })
  filename!: string;

  @ApiProperty({ example: 'image/png' })
  mimeType!: string;

  @ApiProperty({ example: 'png' })
  extension!: string;

  @ApiProperty({
    example: 204800,
    description: 'حجم به بایت؛ مقدار بزرگ‌تر از عدد امن جاوااسکریپت به‌صورت رشته است.',
    oneOf: [{ type: 'integer' }, { type: 'string', pattern: '^\\d+$' }],
  })
  size!: number | string;

  @ApiProperty({ enum: FileVisibility })
  visibility!: FileVisibility;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  ownerId!: string | null;

  @ApiProperty({
    example: 'http://localhost:3000/api/v1/files/public/0b1c6f0e-6f1c-4a0e-9d6a-2f6a0e9f8b7c.png',
  })
  url!: string;

  @ApiProperty()
  createdAt!: string;
}

export class FileResponseEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: FileResponseDto })
  data!: FileResponseDto;
}
