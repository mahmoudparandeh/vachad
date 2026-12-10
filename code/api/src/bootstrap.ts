import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from '@nestjs/swagger';
import helmet from 'helmet';

import type { AppConfig, SwaggerConfig } from '@config/configuration';
import type { Application } from 'express';

export function createSwaggerDocument(app: INestApplication): OpenAPIObject {
  const appConfig = app.get(ConfigService).getOrThrow<AppConfig>('app');
  const documentConfig = new DocumentBuilder()
    .setTitle(`${appConfig.name} API`)
    .setDescription(
      'مستندات API بک‌اند وچد — هویت و دسترسی، احراز هویت با OTP، مدیریت فایل، شرکت‌ها و نمایندگان و داده‌های پایهٔ مستقل شهرها، واحدها، سمت‌ها و فیلدها.',
    )
    .setVersion(appConfig.version)
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'توکن دسترسی',
      },
      'access-token',
    )
    .build();

  const document = SwaggerModule.createDocument(app, documentConfig);
  const schemas = document.components?.schemas ?? {};
  for (const name of [
    'PersonLookupDto',
    'PersonInputDto',
    'UpdatePersonInputDto',
    'PersonnelInputDto',
    'CreatePersonnelDto',
    'UpdatePersonnelDto',
    'PersonnelCompanionInputDto',
    'CreateCompanionDto',
    'UpdateCompanionDto',
    'UserInputDto',
    'UpdateUserInputDto',
    'CreateUserDto',
    'UpdateUserDto',
    'CreateUnifiedPersonnelDto',
    'UpdateUnifiedPersonnelDto',
    'CreateUnifiedCompanionDto',
    'UpdateUnifiedCompanionDto',
    'CreateUnifiedUserDto',
    'UpdateUnifiedUserDto',
    'SelectRoleDto',
    'SwitchRoleDto',
    'RefreshDto',
  ]) {
    const schema = schemas[name];
    if (schema && !('$ref' in schema)) schema.additionalProperties = false;
  }
  for (const name of ['UserInputDto', 'CreateUserDto']) {
    const schema = schemas[name];
    if (schema && !('$ref' in schema))
      schema.oneOf = [
        { required: ['roleIds'], not: { required: ['roleId'] } },
        { required: ['roleId'], not: { required: ['roleIds'] } },
      ];
  }
  for (const name of ['UpdateUserInputDto', 'UpdateUserDto']) {
    const schema = schemas[name];
    if (schema && !('$ref' in schema)) schema.not = { required: ['roleId', 'roleIds'] };
  }
  for (const prefix of ['admin/auth']) {
    for (const route of ['login/password', 'first-login/set-password']) {
      const operation = document.paths[`/${appConfig.apiPrefix}/${prefix}/${route}`]?.post;
      if (operation) {
        operation.responses['200'] = {
          description: 'مدرک ورود تأیید شد؛ انتخاب نقش هنوز الزامی است و هیچ توکنی صادر نشده است.',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RoleSelectionEnvelopeDto' },
            },
          },
        };
        operation.responses['403'] = {
          description: 'هیچ نقش قابل استفاده‌ای برای حساب موجود نیست؛ NO_USABLE_ROLES.',
        };
      }
    }
    for (const route of ['login/otp/verify', 'refresh']) {
      const operation = document.paths[`/${appConfig.apiPrefix}/${prefix}/${route}`]?.post;
      if (operation)
        operation.responses['200'] = {
          description:
            route === 'refresh'
              ? 'نوسازی در همان نقش نشست یا مجوز محدود انتخاب مجدد پس از مصرف مدرک معتبر نوسازی.'
              : 'انتخاب نقش پس از ورود با کد؛ برای حساب بدون رمز، ابتدا چالش تنظیم رمز.',
          content: {
            'application/json': {
              schema: {
                oneOf: [
                  { $ref: '#/components/schemas/RoleSelectionEnvelopeDto' },
                  {
                    $ref:
                      route === 'refresh'
                        ? '#/components/schemas/TokenEnvelopeDto'
                        : '#/components/schemas/ChallengeEnvelopeDto',
                  },
                ],
              },
            },
          },
        };
    }
  }
  for (const [name, key] of [
    ['UpdateUnifiedPersonnelDto', 'personnel'],
    ['UpdateUnifiedCompanionDto', 'companion'],
    ['UpdateUnifiedUserDto', 'user'],
  ]) {
    const schema = schemas[name!];
    if (schema && !('$ref' in schema))
      schema.anyOf = [{ required: ['person'] }, { required: [key!] }];
  }
  // Multipart is the preserved flat upload contract; nested DTOs use JSON.
  const createBody = document.paths[`/${appConfig.apiPrefix}/admin/users`]?.post?.requestBody;
  const legacyCreate = schemas.CreateUserDto;
  if (createBody && 'content' in createBody && legacyCreate && !('$ref' in legacyCreate))
    createBody.content['multipart/form-data'] = {
      schema: {
        ...legacyCreate,
        properties: {
          ...legacyCreate.properties,
          avatar: { type: 'string', format: 'binary', description: 'تصویر اختیاری حساب' },
        },
      },
    };
  for (const [path, item] of Object.entries(document.paths)) {
    for (const method of ['get', 'post', 'patch', 'put', 'delete'] as const) {
      const operation = item?.[method];
      if (!operation) continue;
      // Website auth inherits endpoints, but belongs only to its own Swagger section.
      if (operation.tags?.includes('احراز هویت وب‌سایت'))
        operation.tags = operation.tags.filter((tag) => tag !== 'احراز هویت مدیران');
      operation.operationId = `${method}_${path.replace(/[^a-zA-Z0-9]+/g, '_')}`;
      const required: unknown = (operation as unknown as Record<string, unknown>)[
        'x-required-permissions'
      ];
      if (Array.isArray(required))
        operation.description =
          `${operation.description ?? ''}\n\nمجوزهای الزامی: ${required.join('، ')}. نقش، دسترسی و نشست در هر درخواست از پایگاه داده بررسی می‌شوند.`.trim();
      if (!operation.responses['429'])
        operation.responses['429'] = {
          description: 'تعداد درخواست‌ها بیش از حد مجاز است؛ Retry-After را رعایت کنید.',
        };
    }
  }
  const update = document.paths[`/${appConfig.apiPrefix}/admin/users/{id}`]?.patch;
  const body = update?.requestBody;
  if (body && 'content' in body)
    body.content['multipart/form-data'] = {
      schema: {
        ...schemas.UpdateUserDto,
        properties: {
          ...(schemas.UpdateUserDto && !('$ref' in schemas.UpdateUserDto)
            ? schemas.UpdateUserDto.properties
            : {}),
          avatar: {
            type: 'string',
            format: 'binary',
            description: 'تصویر آواتار جدید؛ هم‌زمان با removeAvatar=true مجاز نیست.',
          },
        },
      },
    };
  const companyGroups = document.components?.schemas?.CompanyTypeBasedDto;
  if (companyGroups && !('$ref' in companyGroups)) companyGroups.additionalProperties = false;
  return document;
}

/**
 * Applies every application-level concern that is independent of the HTTP
 * adapter. Shared by main.ts and the e2e suite so tests exercise the real
 * bootstrap (prefix, helmet, CORS, Swagger, shutdown hooks).
 *
 * Public files are intentionally **not** mounted as static assets. They are
 * served by `FilesController`, which loads the database row first, so a
 * soft-deleted row stops being reachable without deleting its bytes.
 */
export function configureApp(app: INestApplication): void {
  const configService = app.get(ConfigService);
  const appConfig = configService.getOrThrow<AppConfig>('app');
  const swaggerConfig = configService.getOrThrow<SwaggerConfig>('swagger');

  app.setGlobalPrefix(appConfig.apiPrefix);
  if (configService.get<boolean>('auth.trustProxy')) {
    (app.getHttpAdapter().getInstance() as Application).set('trust proxy', 1);
  }
  app.use(helmet());
  app.enableCors({
    origin: appConfig.corsOrigins,
    credentials: true,
  });

  if (swaggerConfig.enabled) {
    SwaggerModule.setup(swaggerConfig.path, app, createSwaggerDocument(app), {
      jsonDocumentUrl: `${swaggerConfig.path}-json`,
      swaggerOptions: { persistAuthorization: false },
    });
  }

  app.enableShutdownHooks();
}
