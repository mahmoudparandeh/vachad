import 'reflect-metadata';

import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import { configureApp } from './bootstrap';
import type { AppConfig } from '@config/configuration';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  configureApp(app);

  const configService = app.get(ConfigService);
  const appConfig = configService.getOrThrow<AppConfig>('app');

  await app.listen(appConfig.port, '0.0.0.0');

  Logger.log(
    `${appConfig.name} is listening on ${appConfig.url} (prefix: /${appConfig.apiPrefix})`,
    'Bootstrap',
  );
}

bootstrap().catch((error: unknown) => {
  Logger.error(
    {
      event: 'application.bootstrap.failed',
      reason:
        error instanceof Error && error.message.startsWith('Environment validation failed')
          ? error.message
          : 'Bootstrap failed',
    },
    'Bootstrap',
  );
  process.exitCode = 1;
});
