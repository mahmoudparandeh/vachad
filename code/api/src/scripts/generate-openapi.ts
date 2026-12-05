import 'reflect-metadata';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '@/app.module';
import { createSwaggerDocument } from '@/bootstrap';

async function generate() {
  const app = await NestFactory.create(AppModule, { logger: false });
  try {
    app.setGlobalPrefix(app.get(ConfigService).getOrThrow<string>('app.apiPrefix'));
    const document = createSwaggerDocument(app);
    await writeFile(resolve('openapi.json'), `${JSON.stringify(document, null, 2)}\n`);
    process.stdout.write('openapi.json generated\n');
  } finally {
    await app.close();
  }
}
void generate().catch(() => {
  process.stderr.write('OpenAPI generation failed; verify environment configuration\n');
  process.exitCode = 1;
});
