import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ThrottleConfig } from '@config/configuration';
import { PrismaService } from '@/prisma/prisma.service';
import { PasswordService } from '@modules/auth/password.service';
import { createTestApp } from './create-test-app';
import { createTestUser, ensureRbac, signAccessToken } from './fixtures/auth.helper';
import { RuntimeHttp } from './fixtures/runtime-http';
import { verifyUnifiedPersons } from './fixtures/unified-person-runtime';

describe('Unified identity HTTP acceptance matrix', () => {
  let app: INestApplication;
  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await app.close();
  });
  it('verifies authoritative resolution, atomic updates, validation, permissions, shared reflection and proof invalidation over TCP', async () => {
    app.get(ConfigService).getOrThrow<ThrottleConfig>('throttle').limit = 10000;
    await app.listen(0, '127.0.0.1');
    const prisma = app.get(PrismaService);
    await ensureRbac(prisma);
    const token = await signAccessToken(
      app,
      (await createTestUser(prisma, { roleSlug: 'super-admin' })).id,
    );
    await verifyUnifiedPersons(
      new RuntimeHttp(await app.getUrl()),
      prisma,
      token,
      app.get(PasswordService),
    );
  }, 120000);
});
