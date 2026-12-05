import { randomUUID } from 'node:crypto';

import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { Injectable, Logger } from '@nestjs/common';
import type { Response } from 'express';
import type { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

import { REQUEST_ID_HEADER } from '@common/constants/app.constants';
import type { RequestWithId } from '@common/interfaces/api-response.interface';
import { requestRoute } from '@common/utils/request-route';

/**
 * Assigns a request id, exposes it as the `x-request-id` response header and
 * logs method/path/status/duration. It never logs headers, bodies or secrets.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithId>();
    const response = http.getResponse<Response>();

    const requestId = request.requestId ?? randomUUID();
    request.requestId = requestId;
    response.setHeader(REQUEST_ID_HEADER, requestId);

    const method = request.method;
    const route = requestRoute(request);
    const startedAt = Date.now();

    this.logger.log({ event: 'request.started', method, route, requestId });

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - startedAt;
          this.logger.log({
            event: 'request.completed',
            method,
            route,
            status: response.statusCode,
            duration,
            requestId,
          });
        },
        error: () => {
          // The exception filter logs safe metadata for the same request id.
          // Keep this line free of messages so secrets cannot be duplicated here.
          const duration = Date.now() - startedAt;
          this.logger.warn({ event: 'request.failed', method, route, duration, requestId });
        },
      }),
    );
  }
}
