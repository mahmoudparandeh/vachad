import { ConflictException, ForbiddenException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomUUID } from 'node:crypto';
import { PERMISSIONS } from '@common/constants/rbac.constants';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { isValidIranianPhone, normalizeIranianPhone } from '@common/utils/phone';
import { PermissionResolver } from '@modules/rbac/permission-resolver.service';
import type { SmsConfig } from '@config/sms.configuration';
import { SmsFailoverPolicy } from './sms-failover.policy';
import { isSmsKeyConflict, SmsRepository, type SmsRecipient } from './sms.repository';
import { SendSmsDto } from './dto/send-sms.dto';
import type { SmsSendResultDto } from './dto/sms-response.dto';
import { smsResultMessage } from './sms.messages';
import { maskPhone } from '@common/utils/mask';
import type { SmsLogsQueryDto } from './dto/sms-logs-query.dto';

@Injectable()
export class SmsService {
  private activeBatches = 0;

  constructor(
    private readonly config: ConfigService,
    private readonly repository: SmsRepository,
    private readonly policy: SmsFailoverPolicy,
    private readonly permissions: PermissionResolver,
  ) {}

  async send(input: SendSmsDto, actor: AuthenticatedUser, idempotencyKey?: string): Promise<SmsSendResultDto> {
    const settings = this.config.getOrThrow<SmsConfig>('sms');
    if (!settings.enabled)
      throw new ServiceUnavailableException({ code: 'SMS_DISABLED', message: 'سرویس ارسال پیامک غیرفعال است.' });
    if (!(await this.permissions.hasPermission(actor.roleId, PERMISSIONS.SMS_SEND)))
      throw new ForbiddenException({ code: 'FORBIDDEN', message: 'شما مجوز ارسال پیامک را ندارید.' });

    const key = (idempotencyKey?.trim() || randomUUID()).slice(0, 64);
    const digest = createHmac('sha256', settings.contentHashKey)
      .update(
        JSON.stringify({
          userIds: input.userIds,
          message: input.message,
          category: input.category,
          accountType: input.accountType ?? 'ADMIN',
        }),
      )
      .digest('hex');
    const previous = await this.repository.existing(actor.id, key);
    if (previous) {
      if (previous.requestDigest !== digest)
        throw new ConflictException({
          code: 'IDEMPOTENCY_KEY_REUSED',
          message: 'کلید جلوگیری از تکرار قبلاً برای دادهٔ دیگری استفاده شده است.',
        });
      const result = await this.readResult(previous.id, actor.id, true);
      if (result) return result;
      throw new ConflictException({
        code: 'IDEMPOTENCY_KEY_IN_PROGRESS',
        message: 'درخواست همسان هنوز در حال پردازش است؛ برای جلوگیری از ارسال تکراری دوباره‌سازی انجام نشد.',
      });
    }
    if (this.activeBatches >= settings.concurrency * 2)
      throw new ServiceUnavailableException({
        code: 'SMS_CAPACITY_EXCEEDED',
        message: 'ظرفیت هم‌زمان ارسال پیامک تکمیل است.',
      });

    const accountType = input.accountType ?? 'ADMIN';
    const rows = await this.repository.resolve(input.userIds, accountType);
    const byId = new Map(rows.map((row) => [row.id, row]));
    const seenPhones = new Set<string>();
    const recipients: SmsRecipient[] = input.userIds.map((requestedUserId) => {
      const row = byId.get(requestedUserId);
      const identity = {
        requestedUserId,
        userId: accountType === 'ADMIN' ? requestedUserId : null,
        websiteUserId: accountType === 'WEBSITE' ? requestedUserId : null,
      };
      if (!row) return { ...identity, phoneSnapshot: null, errorCode: 'USER_NOT_FOUND' };
      if (row.status !== 'ACTIVE') return { ...identity, phoneSnapshot: null, errorCode: 'USER_INACTIVE' };
      const phone = row.person?.phone ? normalizeIranianPhone(row.person.phone) : '';
      if (!phone || !isValidIranianPhone(phone))
        return { ...identity, phoneSnapshot: null, errorCode: 'INVALID_PHONE' };
      if (seenPhones.has(phone))
        return { ...identity, phoneSnapshot: phone, errorCode: 'DUPLICATE_PHONE' };
      seenPhones.add(phone);
      return { ...identity, phoneSnapshot: phone, errorCode: null };
    });

    let batchId: string;
    try {
      batchId = await this.repository.reserve(
        {
          requestedById: actor.id,
          idempotencyKey: key,
          requestDigest: digest,
          category: input.category,
          accountType,
          messageLength: input.message.length,
        },
        recipients,
      );
    } catch (error) {
      if (isSmsKeyConflict(error)) {
        const replay = await this.repository.existing(actor.id, key);
        if (replay?.requestDigest === digest)
          return (await this.readResult(replay.id, actor.id, true)) ?? this.inProgressResult(replay.id, input.userIds.length);
      }
      throw error;
    }

    this.activeBatches += 1;
    try {
      const logs = await this.repository.logs(batchId);
      const queue = logs.filter((log) => log.status === 'PENDING' && log.phoneSnapshot);
      const workers = Array.from(
        { length: Math.min(settings.concurrency, Math.max(queue.length, 1)) },
        async () => {
          while (queue.length > 0) {
            const log = queue.shift();
            if (!log || !(await this.repository.claim(log.id))) continue;
            const outcome = await this.policy.send(
              log.phoneSnapshot!,
              input.message,
              Date.now() + settings.totalTimeout,
              {
                started: async (provider, sequence) => {
                  await this.repository.started(log.id, provider, sequence);
                },
                finished: async (provider, sequence, result) => {
                  await this.repository.finished(log.id, sequence, result);
                },
              },
            );
            await this.repository.terminal(log.id, outcome.status, outcome.errorCode);
          }
        },
      );
      await Promise.all(workers);
      await this.repository.complete(batchId);
    } finally {
      this.activeBatches -= 1;
    }
    return (await this.readResult(batchId, actor.id, false)) ?? this.inProgressResult(batchId, input.userIds.length);
  }

  async listLogs(query: SmsLogsQueryDto, actor: AuthenticatedUser) {
    if (!(await this.permissions.hasPermission(actor.roleId, PERMISSIONS.SMS_SEND)))
      throw new ForbiddenException({ code: 'FORBIDDEN', message: 'شما مجوز مشاهدهٔ لاگ پیامک را ندارید.' });
    const rows = await this.repository.list(query);
    return rows.map((row) => ({ id: row.id, batchId: row.batchId, requestedUserId: row.requestedUserId, category: row.category, status: row.status, phone: row.phoneSnapshot ? maskPhone(row.phoneSnapshot) : null, errorCode: row.errorCode, attempts: row.attempts.length, createdAt: row.createdAt.toISOString() }));
  }

  private async readResult(
    batchId: string,
    requestedById: string,
    replayed: boolean,
  ): Promise<SmsSendResultDto | null> {
    const batch = await this.repository.read(batchId, requestedById);
    if (!batch) return null;
    const results = batch.logs.map((log) => {
      const attempt = log.attempts[0] ?? null;
      return {
        userId: log.requestedUserId,
        logId: log.id,
        status: log.status,
        errorCode: log.errorCode,
        message: smsResultMessage(log.status, log.errorCode),
        attempts: log.attempts.length,
        provider: attempt?.provider ?? null,
        providerMessageId: attempt?.providerMessageId ?? null,
      };
    });
    const accepted = results.filter((result) => result.status === 'SENT').length;
    const failed = results.filter((result) => result.status === 'FAILED').length;
    const uncertain = results.filter(
      (result) => result.status === 'UNKNOWN' || result.status === 'SENDING' || result.status === 'PENDING',
    ).length;
    const skipped = results.filter((result) => result.status === 'SKIPPED').length;
    return {
      batchId: batch.id,
      replayed,
      state: batch.completedAt ? 'COMPLETED' : 'PROCESSING',
      total: results.length,
      accepted,
      failed,
      uncertain,
      skipped,
      partialSuccess: accepted > 0 && accepted < results.length,
      results,
    };
  }

  private inProgressResult(batchId: string, total: number): SmsSendResultDto {
    return {
      batchId,
      replayed: true,
      state: 'PROCESSING',
      total,
      accepted: 0,
      failed: 0,
      uncertain: total,
      skipped: 0,
      partialSuccess: false,
      results: [],
    };
  }
}
