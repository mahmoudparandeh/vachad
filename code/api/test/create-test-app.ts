import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';

import { AppModule } from '@/app.module';
import { configureApp } from '@/bootstrap';
import { TestFixturesModule } from './fixtures/test-fixtures.module';
import { OTP_PROVIDER } from '@modules/otp/otp-provider.interface';
import { testOtp } from './fixtures/otp.helper';
import { loadTestEnvironment, verifyTestDatabaseIdentity } from './test-environment';

/**
 * Boots the real AppModule with the same bootstrap as main.ts.
 * When `withFixtures` is true a test-only controller module is added so the
 * global pipe/filter/interceptor can be exercised without adding business
 * endpoints to the application.
 */
export async function createTestApp(
  withFixtures = false,
  options: { swagger?: boolean } = {},
): Promise<INestApplication> {
  await verifyTestDatabaseIdentity(loadTestEnvironment());
  const imports = withFixtures ? [AppModule, TestFixturesModule] : [AppModule];

  const moduleRef = await Test.createTestingModule({ imports })
    .overrideProvider(OTP_PROVIDER)
    .useValue(testOtp)
    .compile();
  const app = moduleRef.createNestApplication();

  if (options.swagger !== undefined)
    app.get(ConfigService).getOrThrow<{ enabled: boolean }>('swagger').enabled = options.swagger;

  configureApp(app);
  await app.init();

  return app;
}
