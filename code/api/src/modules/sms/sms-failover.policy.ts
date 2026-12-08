import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { SmsConfig } from '@config/sms.configuration';
import { SmsProviderRegistry } from './sms-provider.registry';
import { unknownSmsResult, type SmsProviderResult } from './sms-provider';

export interface SmsAttemptObserver {
  started(provider: string, sequence: number): Promise<void>;
  finished(provider: string, sequence: number, result: SmsProviderResult): Promise<void>;
}

@Injectable()
export class SmsFailoverPolicy {
  constructor(private readonly config: ConfigService, private readonly registry: SmsProviderRegistry) {}

  async send(phone: string, message: string, deadline: number, observer: SmsAttemptObserver): Promise<{ status: 'SENT' | 'FAILED' | 'UNKNOWN'; errorCode: string | null }> {
    const settings = this.config.getOrThrow<SmsConfig>('sms');
    let sequence = 0;
    let lastCode = 'NO_PROVIDER';
    for (const provider of this.registry.ordered()) {
      for (let retry = 0; retry <= settings.maxRetriesPerProvider; retry += 1) {
        if (Date.now() >= deadline) return { status: 'FAILED', errorCode: 'BATCH_DEADLINE' };
        sequence += 1;
        // Write-ahead attempt history is mandatory before any external effect.
        await observer.started(provider.id, sequence);
        const remaining = Math.min(settings.requestTimeout, deadline - Date.now());
        if (remaining <= 0) {
          await observer.finished(provider.id, sequence, { status: 'PERMANENT_FAILURE', failureKind: 'PERMANENT', code: 'BATCH_DEADLINE', providerMessageId: null });
          return { status: 'FAILED', errorCode: 'BATCH_DEADLINE' };
        }
        const controller = new AbortController();
        let timer: ReturnType<typeof setTimeout> | undefined;
        let result: SmsProviderResult;
        try {
          result = await Promise.race([
            Promise.resolve().then(() => provider.send({ phone, message, signal: controller.signal })).catch(() => unknownSmsResult()),
            new Promise<SmsProviderResult>((resolve) => {
              timer = setTimeout(() => { controller.abort(); resolve(unknownSmsResult('TIMEOUT')); }, remaining);
            }),
          ]);
        } finally { clearTimeout(timer); }
        await observer.finished(provider.id, sequence, result);
        if (result.status === 'ACCEPTED') return { status: 'SENT', errorCode: null };
        if (result.status === 'UNKNOWN') return { status: 'UNKNOWN', errorCode: result.code };
        if (result.status === 'PERMANENT_FAILURE') return { status: 'FAILED', errorCode: result.code };
        // Only an adapter's explicit proof of non-acceptance permits another send.
        if (!['API', 'NETWORK'].includes(result.failureKind ?? '')) return { status: 'UNKNOWN', errorCode: 'ACCEPTANCE_UNKNOWN' };
        lastCode = result.code ?? 'PROVIDERS_EXHAUSTED';
      }
    }
    return { status: 'FAILED', errorCode: lastCode };
  }
}
