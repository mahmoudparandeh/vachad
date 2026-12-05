import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '@/generated/prisma/client';
import { createExtendedClient, type ExtendedPrismaClient } from './soft-delete.extension';

/**
 * The only place in the application where PrismaClient is instantiated.
 *
 * Two clients are exposed:
 *   - `client` is the soft-delete extended client. Use it for all normal
 *     business operations; soft-deleted rows are invisible and deletes are
 *     converted into `deletedAt` updates.
 *   - `base` is the raw client. Use it only for privileged flows that must see
 *     deleted rows (restore, uniqueness checks across deleted data) or for
 *     `$queryRaw`. Documented in doc/14-database-models.md.
 *
 * Prisma ORM 7 connects through the pg driver adapter.
 */
@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  readonly base: PrismaClient;
  readonly client: ExtendedPrismaClient;

  constructor(configService: ConfigService) {
    const connectionString = configService.getOrThrow<string>('database.url');
    const adapter = new PrismaPg({ connectionString });
    this.base = new PrismaClient({ adapter });
    this.client = createExtendedClient(this.base);
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.base.$connect();
      this.logger.log('Prisma connected to PostgreSQL');
    } catch (error) {
      this.logger.error({ event: 'database.connection.failed' });
      throw error;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.base.$disconnect();
    this.logger.log('Prisma disconnected from PostgreSQL');
  }
}
