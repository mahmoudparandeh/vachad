import { ApiProperty } from '@nestjs/swagger';

export class HealthDatabaseDto {
  @ApiProperty({ enum: ['up', 'down'], example: 'up' })
  status!: 'up' | 'down';

  @ApiProperty({ example: 3, description: 'Database round-trip latency in milliseconds' })
  latencyMs!: number;
}

export class HealthDataDto {
  @ApiProperty({ example: 'ok' })
  status!: 'ok';

  @ApiProperty({ example: 1234, description: 'Process uptime in seconds' })
  uptime!: number;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  timestamp!: string;

  @ApiProperty({ example: '1.0.0' })
  version!: string;

  @ApiProperty({ type: HealthDatabaseDto })
  database!: HealthDatabaseDto;
}

export class HealthResponseDto {
  @ApiProperty({ example: true })
  success!: true;

  @ApiProperty({ example: 'سرویس در وضعیت سالم است.' })
  message!: string;

  @ApiProperty({ type: HealthDataDto })
  data!: HealthDataDto;
}
