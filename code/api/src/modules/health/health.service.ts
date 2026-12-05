import { Injectable, ServiceUnavailableException } from '@nestjs/common';

import { APP_VERSION } from '@common/constants/app.constants';
import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import { PrismaService } from '@/prisma/prisma.service';
import type { HealthDataDto } from './dto/health-response.dto';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<HealthDataDto> {
    const startedAt = Date.now();

    try {
      await this.prisma.client.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException({
        code: ERROR_CODES.DATABASE_UNAVAILABLE,
        message: MESSAGES.DATABASE_UNAVAILABLE,
      });
    }

    return {
      status: 'ok',
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      version: APP_VERSION,
      database: {
        status: 'up',
        latencyMs: Date.now() - startedAt,
      },
    };
  }
}
