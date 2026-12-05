import { createHash } from 'node:crypto';
import { HttpException, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { ACCOUNT_CONTEXT_KEY, type AccountType } from '@modules/auth/account-context';
import type { Request, Response } from 'express';
import type { AuthConfig, ThrottleConfig } from '@config/configuration';
import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import { normalizeNationalCode } from '@common/utils/national-code';

/** Process-local fixed windows. Deploy a shared gateway limiter for multiple instances. */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly windows = new Map<string, { count: number; expiresAt: number }>();
  private lastCleanup = 0;
  constructor(
    private readonly config: ConfigService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const now = Date.now();
    if (now - this.lastCleanup > 10000) {
      for (const [key, value] of this.windows) if (value.expiresAt <= now) this.windows.delete(key);
      this.lastCleanup = now;
    }
    const general = this.config.getOrThrow<ThrottleConfig>('throttle');
    this.consume(`global:${request.ip}`, general.limit, general.ttl, response);
    const accountType = this.reflector.getAllAndOverride<AccountType>(ACCOUNT_CONTEXT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!accountType) return true;
    const auth = this.config.getOrThrow<AuthConfig>('auth');
    this.consume(`auth-ip:${request.ip}`, auth.ipThrottleLimit, auth.throttleTtl, response);
    const body: unknown = request.body;
    if (body && typeof body === 'object') {
      const fields = body as Record<string, unknown>;
      let identifier =
        typeof fields.nationalCode === 'string' ? normalizeNationalCode(fields.nationalCode) : '';
      if (!identifier && typeof fields.refreshToken === 'string') {
        identifier = fields.refreshToken;
        // This untrusted claim is used only as a limiter key; refresh verifies its signature separately.
        try {
          const parsed: unknown = JSON.parse(
            Buffer.from(fields.refreshToken.split('.')[1] ?? '', 'base64url').toString(),
          );
          if (
            parsed &&
            typeof parsed === 'object' &&
            'sub' in parsed &&
            typeof parsed.sub === 'string'
          )
            identifier = parsed.sub;
        } catch {
          /* Invalid tokens still share an IP budget. */
        }
      }
      if (identifier)
        this.consume(
          `auth-id:${accountType}:${identifier}`,
          auth.identifierThrottleLimit,
          auth.throttleTtl,
          response,
        );
    }
    return true;
  }

  private consume(rawKey: string, limit: number, ttl: number, response: Response) {
    const key = createHash('sha256').update(rawKey).digest('hex');
    const now = Date.now();
    let window = this.windows.get(key);
    if (!window || window.expiresAt <= now) {
      if (this.windows.size >= 100000) throw this.limited();
      window = { count: 0, expiresAt: now + ttl * 1000 };
      this.windows.set(key, window);
    }
    window.count += 1;
    if (window.count > limit) {
      response.setHeader('Retry-After', Math.max(1, Math.ceil((window.expiresAt - now) / 1000)));
      throw this.limited();
    }
  }
  private limited() {
    return new HttpException(
      { code: ERROR_CODES.TOO_MANY_REQUESTS, message: MESSAGES.TOO_MANY_REQUESTS },
      429,
    );
  }
}
