import { ServiceUnavailableException } from '@nestjs/common';

import { APP_VERSION } from '@common/constants/app.constants';
import { ERROR_CODES } from '@common/constants/error-codes';
import type { PrismaService } from '@/prisma/prisma.service';
import { HealthService } from './health.service';

function createPrismaMock(queryRaw: jest.Mock): PrismaService {
  return { client: { $queryRaw: queryRaw } } as unknown as PrismaService;
}

describe('HealthService', () => {
  it('reports ok with database latency when the query succeeds', async () => {
    const queryRaw = jest.fn().mockResolvedValue([{ '?column?': 1 }]);
    const service = new HealthService(createPrismaMock(queryRaw));

    const result = await service.check();

    expect(result.status).toBe('ok');
    expect(result.version).toBe(APP_VERSION);
    expect(result.database.status).toBe('up');
    expect(result.database.latencyMs).toBeGreaterThanOrEqual(0);
    expect(typeof result.uptime).toBe('number');
    expect(typeof result.timestamp).toBe('string');
  });

  it('throws a 503 ServiceUnavailableException when the database is down', async () => {
    const queryRaw = jest.fn().mockRejectedValue(new Error('connection refused'));
    const service = new HealthService(createPrismaMock(queryRaw));

    const error: unknown = await service.check().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ServiceUnavailableException);
    const exception = error as ServiceUnavailableException;
    expect(exception.getStatus()).toBe(503);
    expect(exception.getResponse()).toMatchObject({
      code: ERROR_CODES.DATABASE_UNAVAILABLE,
    });
  });
});
