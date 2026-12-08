import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';

import { AllExceptionsFilter } from '@common/filters/all-exceptions.filter';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@common/guards/permissions.guard';
import { RateLimitGuard } from '@common/guards/rate-limit.guard';
import { LoggingInterceptor } from '@common/interceptors/logging.interceptor';
import { ResponseInterceptor } from '@common/interceptors/response.interceptor';
import { createValidationPipe } from '@common/pipes/validation-pipe.factory';
import { AppConfigModule } from '@config/config.module';
import { AuthModule } from '@modules/auth/auth.module';
import { FilesModule } from '@modules/files/files.module';
import { HealthModule } from '@modules/health/health.module';
import { RbacModule } from '@modules/rbac/rbac.module';
import { UsersModule } from '@modules/users/users.module';
import { PrismaModule } from '@/prisma/prisma.module';
import { CitiesModule } from '@modules/cities/cities.module';
import { UnitsModule } from '@modules/units/units.module';
import { PositionsModule } from '@modules/positions/positions.module';
import { FieldsModule } from '@modules/fields/fields.module';
import { CompaniesModule } from '@modules/companies/companies.module';
import { PersonsModule } from '@modules/persons/persons.module';
import { WebsiteUsersModule } from '@modules/website-users/website-users.module';
import { PersonnelModule } from '@modules/personnel/personnel.module';
import { PersonRelationshipsModule } from '@modules/person-relationships/person-relationships.module';
import { PersonnelCompanionsModule } from '@modules/personnel-companions/personnel-companions.module';
import { SmsModule } from '@modules/sms/sms.module';

/**
 * Root module. Guards run in registration order: authentication first, then
 * permission resolution. PermissionsGuard depends on PermissionResolver, which
 * RbacModule exports.
 */
@Module({
  imports: [
    AppConfigModule,
    PrismaModule,
    AuthModule,
    RbacModule,
    FilesModule,
    UsersModule,
    HealthModule,
    CitiesModule,
    UnitsModule,
    PositionsModule,
    FieldsModule,
    CompaniesModule,
    PersonsModule,
    WebsiteUsersModule,
    PersonnelModule,
    PersonnelCompanionsModule,
    PersonRelationshipsModule,
    SmsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: RateLimitGuard },
    {
      provide: APP_PIPE,
      useFactory: createValidationPipe,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
  ],
})
export class AppModule {}
