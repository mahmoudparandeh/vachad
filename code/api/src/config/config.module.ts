import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';

import configuration from './configuration';
import { validateEnvironment } from './validation';

/**
 * Global, validated configuration module.
 *
 * Load order: `.env.${NODE_ENV}` first, then `.env`. Real process environment
 * variables always win because dotenv does not overwrite existing values.
 */
@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      expandVariables: false,
      envFilePath: [`.env.${process.env.NODE_ENV ?? 'development'}`, '.env'],
      load: [configuration],
      validate: validateEnvironment,
    }),
  ],
})
export class AppConfigModule {}
