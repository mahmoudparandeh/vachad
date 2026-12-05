import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { MESSAGES } from '@common/constants/messages.fa';
import { RESPONSE_MESSAGE_KEY } from '@common/decorators/response-message.decorator';
import type { ApiSuccessResponse } from '@common/interfaces/api-response.interface';
import type { SwaggerConfig } from '@config/configuration';

function isStandardEnvelope(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record['success'] === 'boolean' &&
    'message' in record &&
    ('data' in record || 'errors' in record)
  );
}

/**
 * Wraps successful handler results into the standard envelope:
 *   { success: true, message, data }
 *
 * It is deliberately conservative: already-standard payloads, Swagger/static
 * routes and 204 responses pass through untouched. Arrays and primitives are
 * placed inside `data` without being altered.
 */
@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiSuccessResponse<T | null> | T
> {
  constructor(
    private readonly reflector: Reflector,
    private readonly configService: ConfigService,
  ) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiSuccessResponse<T | null> | T> {
    const http = context.switchToHttp();
    const request = http.getRequest<{ originalUrl?: string }>();
    const response = http.getResponse<{ statusCode?: number }>();

    if (this.shouldSkip(request.originalUrl ?? '', response.statusCode)) {
      return next.handle();
    }

    const message =
      this.reflector.getAllAndOverride<string>(RESPONSE_MESSAGE_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? MESSAGES.SUCCESS;

    return next.handle().pipe(
      map((data) => {
        if (isStandardEnvelope(data)) {
          return data;
        }
        return {
          success: true,
          message,
          data: data ?? null,
        } satisfies ApiSuccessResponse<T | null>;
      }),
    );
  }

  private shouldSkip(originalUrl: string, statusCode: number | undefined): boolean {
    if (statusCode === 204) {
      return true;
    }

    const swagger = this.configService.get<SwaggerConfig>('swagger');
    const swaggerPath = (swagger?.path ?? 'swagger').replace(/^\/+/, '');
    const path = originalUrl.split('?')[0] ?? '';

    return (
      path === `/${swaggerPath}` ||
      path.startsWith(`/${swaggerPath}/`) ||
      path.startsWith(`/${swaggerPath}-`) ||
      path === '/favicon.ico'
    );
  }
}
