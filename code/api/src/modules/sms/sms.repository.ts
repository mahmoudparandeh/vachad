import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { Prisma } from '@/generated/prisma/client';
import type { SmsAccountType, SmsCategory, SmsStatus } from '@/generated/prisma/enums';
import type { SmsProviderResult } from './sms-provider';

export interface SmsRecipient {
  requestedUserId: string;
  userId: string | null;
  websiteUserId: string | null;
  phoneSnapshot: string | null;
  errorCode: string | null;
}

export const SMS_LOG_SELECT = {
  id: true, requestedUserId: true, status: true, errorCode: true,
  attempts: { where: { deletedAt: null }, orderBy: { sequence: 'desc' as const }, select: { provider: true, providerMessageId: true } },
} as const;

@Injectable()
export class SmsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async resolve(userIds: string[], accountType: SmsAccountType) {
    const args = {
      where: { id: { in: userIds }, person: { is: { deletedAt: null } } },
      select: { id: true, status: true, person: { select: { phone: true } } },
    };
    return accountType === 'ADMIN' ? this.prisma.client.user.findMany(args) : this.prisma.client.websiteUser.findMany(args);
  }

  /** Raw read intentionally includes deleted keys to prevent resurrection/resending. */
  existing(requestedById: string, idempotencyKey: string) {
    return this.prisma.base.smsBatch.findUnique({
      where: { requestedById_idempotencyKey: { requestedById, idempotencyKey } },
      select: { id: true, requestDigest: true, deletedAt: true },
    });
  }

  reserve(input: { requestedById: string; idempotencyKey: string; requestDigest: string; category: SmsCategory; accountType: SmsAccountType; messageLength: number }, recipients: SmsRecipient[]) {
    // All children are written atomically before the first provider request.
    // Explicit base transaction is required by the existing soft-delete extension.
    return this.prisma.base.$transaction(async (tx) => {
      const batch = await tx.smsBatch.create({ data: input, select: { id: true } });
      await tx.smsLog.createMany({ data: recipients.map((recipient, position) => ({
        ...recipient, batchId: batch.id, position, category: input.category,
        status: recipient.errorCode ? recipient.errorCode === 'DUPLICATE_PHONE' ? 'SKIPPED' : 'FAILED' : 'PENDING',
      })) });
      return batch.id;
    });
  }

  logs(batchId: string) {
    return this.prisma.client.smsLog.findMany({ where: { batchId }, orderBy: { position: 'asc' }, select: { id: true, status: true, phoneSnapshot: true } });
  }

  async claim(logId: string) {
    const result = await this.prisma.client.smsLog.updateMany({ where: { id: logId, status: 'PENDING' }, data: { status: 'SENDING' } });
    return result.count === 1;
  }

  started(smsLogId: string, provider: string, sequence: number) {
    return this.prisma.client.smsAttempt.create({ data: { smsLogId, provider, sequence }, select: { id: true } });
  }

  finished(smsLogId: string, sequence: number, result: SmsProviderResult) {
    return this.prisma.client.smsAttempt.update({
      where: { smsLogId_sequence: { smsLogId, sequence } },
      data: { status: result.status, failureKind: result.failureKind, errorCode: result.code, providerMessageId: result.providerMessageId, finishedAt: new Date() },
      select: { id: true },
    });
  }

  terminal(logId: string, status: 'SENT' | 'FAILED' | 'UNKNOWN', errorCode: string | null) {
    return this.prisma.client.smsLog.update({ where: { id: logId }, data: { status, errorCode, acceptedAt: status === 'SENT' ? new Date() : null }, select: { id: true } });
  }

  complete(batchId: string) {
    return this.prisma.client.smsBatch.update({ where: { id: batchId }, data: { completedAt: new Date() }, select: { id: true } });
  }

  read(batchId: string, requestedById: string) {
    return this.prisma.client.smsBatch.findFirst({
      where: { id: batchId, requestedById },
      select: { id: true, createdAt: true, completedAt: true, logs: { where: { deletedAt: null }, orderBy: { position: 'asc' }, select: SMS_LOG_SELECT } },
    });
  }

  list(query: { category?: SmsCategory; status?: SmsStatus; limit: number }) {
    return this.prisma.client.smsLog.findMany({
      where: { ...(query.category ? { category: query.category } : {}), ...(query.status ? { status: query.status } : {}) },
      orderBy: { createdAt: 'desc' }, take: query.limit,
      select: { id: true, batchId: true, requestedUserId: true, category: true, status: true, phoneSnapshot: true, errorCode: true, createdAt: true, attempts: { where: { deletedAt: null }, select: { id: true } } },
    });
  }
}

export function isSmsKeyConflict(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}
