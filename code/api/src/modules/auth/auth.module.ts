import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { JwtStrategy, resolveAccessSecret } from './jwt.strategy';
import { PasswordService } from './password.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { WebsiteAuthController } from './website-auth.controller';
import { AdminRoleAuthController } from './admin-role-auth.controller';
import { OtpModule } from '@modules/otp/otp.module';
import { ChallengeService } from './challenge.service';
import { TokenService } from './token.service';
import { FilesModule } from '@modules/files/files.module';
import { RbacModule } from '@modules/rbac/rbac.module';

/**
 * Authentication flows and shared JWT/password infrastructure.
 */
@Module({
  imports: [
    OtpModule,
    FilesModule,
    RbacModule,
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: resolveAccessSecret(configService),
      }),
    }),
  ],
  controllers: [AuthController, WebsiteAuthController, AdminRoleAuthController],
  providers: [JwtStrategy, PasswordService, AuthService, ChallengeService, TokenService],
  exports: [JwtModule, PasswordService],
})
export class AuthModule {}
