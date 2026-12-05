import { ApiProperty } from '@nestjs/swagger';

/** Shared success envelope produced by ResponseInterceptor. */
export class SuccessEnvelopeDto {
  @ApiProperty({ example: true })
  success!: true;

  @ApiProperty({ example: 'عملیات با موفقیت انجام شد.' })
  message!: string;
}

/** Envelope for handlers that return no data (e.g. DELETE). */
export class MessageEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({
    nullable: true,
    example: null,
    type: 'object',
    additionalProperties: false,
    description: 'این عملیات داده‌ای برنمی‌گرداند.',
  })
  data!: null;
}
