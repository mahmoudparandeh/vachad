import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { SmsService } from './sms.service';
import { SmsRepository } from './sms.repository';
import { SmsFailoverPolicy } from './sms-failover.policy';
import { PermissionResolver } from '@modules/rbac/permission-resolver.service';
import { PrismaService } from '@/prisma/prisma.service';
import { smsConfiguration } from '@config/sms.configuration';
import { smsRequestFactory } from '../../../test/fixtures/sms.factory';
import { SendSmsDto } from './dto/send-sms.dto';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { plainToInstance } from 'class-transformer';
import { randomUUID } from 'node:crypto';

function actorFactory(): AuthenticatedUser { return { id: randomUUID(), personId: randomUUID(), sessionId: randomUUID(), roleId: randomUUID(), roleSlug: 'sms-operator', status: 'ACTIVE', accountType: 'ADMIN' }; }

describe('SMS service authorization', () => {
  it('requires read permission for the target account type before any recipient lookup', async () => {
    const settings = smsConfiguration({});
    settings.enabled = true;
    const count = jest.fn().mockResolvedValue(0);
    const findMany = jest.fn().mockResolvedValue([]);
    const module = await Test.createTestingModule({ providers: [SmsService, SmsRepository, PermissionResolver, { provide: ConfigService, useValue: new ConfigService({ sms: settings }) }, { provide: PrismaService, useValue: { client: { rolePermission: { count }, user: { findMany } } } }, { provide: SmsFailoverPolicy, useValue: {} }] }).compile();
    const input = plainToInstance(SendSmsDto, smsRequestFactory());

    await expect(module.get(SmsService).send(input, actorFactory())).rejects.toMatchObject({ status: 403 });

    await module.close();
  });
});
