import { BadRequestException, ValidationPipe } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES, VALIDATION_CONSTRAINT_MESSAGES } from '@common/constants/messages.fa';
import type { ApiErrorDetail } from '@common/interfaces/api-response.interface';

function flattenValidationErrors(errors: ValidationError[], parentPath = ''): ApiErrorDetail[] {
  const details: ApiErrorDetail[] = [];

  for (const error of errors) {
    const field = parentPath ? `${parentPath}.${error.property}` : error.property;

    if (error.constraints) {
      for (const [constraint, defaultMessage] of Object.entries(error.constraints)) {
        details.push({
          field,
          message: VALIDATION_CONSTRAINT_MESSAGES[constraint] ?? defaultMessage,
        });
      }
    }

    if (error.children && error.children.length > 0) {
      details.push(...flattenValidationErrors(error.children, field));
    }
  }

  if (details.length === 0) {
    details.push({ field: 'body', message: MESSAGES.VALIDATION_FAILED });
  }

  return details;
}

/**
 * Builds the single global ValidationPipe. Used by AppModule via APP_PIPE and
 * therefore active in both the application and the e2e test module.
 */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: false },
    stopAtFirstError: false,
    exceptionFactory: (errors: ValidationError[]) =>
      new BadRequestException({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: MESSAGES.VALIDATION_FAILED,
        errors: flattenValidationErrors(errors),
      }),
  });
}
