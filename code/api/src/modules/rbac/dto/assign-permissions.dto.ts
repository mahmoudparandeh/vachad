import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, ArrayUnique, IsArray, IsUUID } from 'class-validator';

export class AssignPermissionsDto {
  @ApiProperty({
    type: [String],
    description: 'شناسه دسترسی‌هایی که باید به نقش تخصیص داده شوند',
    example: ['6dd2f7d6-9c86-4e52-8a6f-2d9f9b0d4f11'],
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  permissionIds!: string[];
}
