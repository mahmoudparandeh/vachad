import { ApiProperty } from '@nestjs/swagger';

import type { ApiErrorDetail } from '@common/interfaces/api-response.interface';

export class ApiErrorDetailDto implements ApiErrorDetail {
  @ApiProperty({ example: 'phoneNumber', description: 'Field that failed validation' })
  field!: string;

  @ApiProperty({ example: 'این فیلد الزامی است.', description: 'Persian error message' })
  message!: string;
}

export class ApiErrorResponseDto {
  @ApiProperty({ example: false })
  success!: false;

  @ApiProperty({ example: 'داده‌های ورودی نامعتبر است.' })
  message!: string;

  @ApiProperty({ type: [ApiErrorDetailDto] })
  errors!: ApiErrorDetailDto[];

  @ApiProperty({ example: 'VALIDATION_ERROR' })
  code!: string;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  timestamp!: string;

  @ApiProperty({ example: '/api/v1/health' })
  path!: string;
}
