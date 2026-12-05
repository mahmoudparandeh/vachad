import type { INestApplication } from '@nestjs/common';

import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';

const describeWithDatabase = process.env.DATABASE_URL ? describe : describe.skip;

describeWithDatabase('PostgreSQL connectivity (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('executes a real query against the test database', async () => {
    const rows = await prisma.client.$queryRaw<Array<{ result: number }>>`SELECT 1 AS result`;

    expect(rows[0]?.result).toBe(1);
  });

  it('is connected to the database named by the test DATABASE_URL', async () => {
    const rows = await prisma.client.$queryRaw<Array<{ current_database: string }>>`
      SELECT current_database() AS current_database
    `;

    expect(rows[0]?.current_database).toBe('vachad_test');
  });
});
