import { Module } from '@nestjs/common';
import { RbacModule } from '@modules/rbac/rbac.module';
import { PrismaModule } from '@/prisma/prisma.module';
import { SmsController } from './sms.controller';
import { SmsService } from './sms.service';
import { SmsRepository } from './sms.repository';
import { SmsFailoverPolicy } from './sms-failover.policy';
import { SmsProviderRegistry } from './sms-provider.registry';
import { FetchSmsHttp } from './sms-http';
import { SMS_HTTP, SMS_PROVIDERS } from './sms-provider';
import { KavenegarProvider } from './providers/kavenegar.provider';
import { MelipayamakProvider } from './providers/melipayamak.provider';

@Module({
  imports: [PrismaModule, RbacModule],
  controllers: [SmsController],
  providers: [
    SmsService,
    SmsRepository,
    SmsFailoverPolicy,
    SmsProviderRegistry,
    FetchSmsHttp,
    KavenegarProvider,
    MelipayamakProvider,
    { provide: SMS_HTTP, useExisting: FetchSmsHttp },
    { provide: SMS_PROVIDERS, inject: [KavenegarProvider, MelipayamakProvider], useFactory: (kavenegar: KavenegarProvider, melipayamak: MelipayamakProvider) => [kavenegar, melipayamak] },
  ],
  exports: [SmsService],
})
export class SmsModule {}
