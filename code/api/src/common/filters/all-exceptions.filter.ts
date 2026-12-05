import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import { Catch, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';

import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES, STATUS_MESSAGES } from '@common/constants/messages.fa';
import { requestRoute } from '@common/utils/request-route';
import { randomUUID } from 'node:crypto';
import type {
  ApiErrorDetail,
  ApiErrorResponse,
  RequestWithId,
} from '@common/interfaces/api-response.interface';

const STATUS_CODES: Readonly<Record<number, string>> = {
  400: ERROR_CODES.BAD_REQUEST,
  401: ERROR_CODES.UNAUTHORIZED,
  403: ERROR_CODES.FORBIDDEN,
  404: ERROR_CODES.NOT_FOUND,
  409: ERROR_CODES.CONFLICT,
  413: ERROR_CODES.PAYLOAD_TOO_LARGE,
  415: ERROR_CODES.UNSUPPORTED_MEDIA_TYPE,
  429: ERROR_CODES.TOO_MANY_REQUESTS,
  500: ERROR_CODES.INTERNAL_SERVER_ERROR,
  503: ERROR_CODES.SERVICE_UNAVAILABLE,
};

interface ResolvedError {
  status: number;
  code: string;
  message: string;
  errors: ApiErrorDetail[];
}

function toErrorDetails(value: unknown): ApiErrorDetail[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item): ApiErrorDetail[] => {
    if (typeof item === 'string') {
      return [{ field: 'body', message: item }];
    }
    if (typeof item === 'object' && item !== null) {
      const record = item as Record<string, unknown>;
      const field = typeof record['field'] === 'string' ? record['field'] : 'body';
      const message =
        typeof record['message'] === 'string' ? record['message'] : MESSAGES.VALIDATION_FAILED;
      return [{ field, message }];
    }
    return [];
  });
}

/**
 * Single global exception filter. Every failure leaves the application as:
 *   { success: false, message, errors, code, timestamp, path }
 *
 * Unknown errors use a generic Persian message. Logs carry safe metadata and
 * the request id, never exception messages, SQL parameters or stack traces.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithId>();

    const resolved = this.resolve(exception);
    const requestId = request.requestId ?? randomUUID();
    request.requestId = requestId;
    response.setHeader?.('x-request-id', requestId);
    const method = request.method;
    const url = request.originalUrl.split('?')[0] ?? '/';
    const event = {
      event: 'request.error',
      requestId,
      method,
      route: requestRoute(request),
      status: resolved.status,
      code: resolved.code,
    };

    if (resolved.status >= 500) {
      this.logger.error(event);
    } else {
      this.logger.warn(event);
    }

    const body: ApiErrorResponse = {
      success: false,
      message: resolved.message,
      errors: resolved.errors,
      code: resolved.code,
      timestamp: new Date().toISOString(),
      path: url,
    };

    response.status(resolved.status).json(body);
  }

  private resolve(exception: unknown): ResolvedError {
    if (exception && typeof exception === 'object' && 'code' in exception) {
      if (exception.code === 'P2002')
        return { status: 409, code: ERROR_CODES.CONFLICT, message: MESSAGES.CONFLICT, errors: [] };
      if (exception.code === 'P2025')
        return {
          status: 404,
          code: ERROR_CODES.NOT_FOUND,
          message: MESSAGES.NOT_FOUND,
          errors: [],
        };
    }
    if (!(exception instanceof HttpException)) {
      return {
        status: 500,
        code: ERROR_CODES.INTERNAL_SERVER_ERROR,
        message: MESSAGES.INTERNAL_SERVER_ERROR,
        errors: [],
      };
    }

    const status = exception.getStatus();
    const payload = exception.getResponse();

    let code = STATUS_CODES[status] ?? ERROR_CODES.INTERNAL_SERVER_ERROR;
    let message = STATUS_MESSAGES[status] ?? MESSAGES.INTERNAL_SERVER_ERROR;
    let errors: ApiErrorDetail[] = [];

    if (typeof payload === 'object' && payload !== null) {
      const record = payload as Record<string, unknown>;
      const payloadCode = record['code'];
      const payloadMessage = record['message'];

      if (typeof payloadCode === 'string') {
        code = payloadCode;
        // Only trust the payload message when the exception explicitly carried
        // a code (our own exceptions / validation factory). Framework defaults
        // stay translated to Persian.
        if (typeof payloadMessage === 'string') {
          message = payloadMessage;
        }
      }

      errors = toErrorDetails(record['errors']);
    }

    return { status, code, message, errors };
  }
}
