import type { ArgumentsHost } from '@nestjs/common';
import {
  BadRequestException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Response } from 'express';

import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import type { ApiErrorResponse, RequestWithId } from '@common/interfaces/api-response.interface';
import { AllExceptionsFilter } from './all-exceptions.filter';

function createHost(): {
  host: ArgumentsHost;
  statusMock: jest.Mock;
  jsonMock: jest.Mock;
} {
  const jsonMock = jest.fn();
  const statusMock = jest.fn().mockReturnValue({ json: jsonMock });
  const response = { status: statusMock } as unknown as Response;
  const request = {
    method: 'GET',
    originalUrl: '/api/v1/unknown',
    requestId: 'request-id-1',
  } as RequestWithId;

  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => request,
    }),
  } as unknown as ArgumentsHost;

  return { host, statusMock, jsonMock };
}

function lastBody(jsonMock: jest.Mock): ApiErrorResponse {
  const calls = jsonMock.mock.calls as unknown[][];
  return calls[0]?.[0] as ApiErrorResponse;
}

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();

  beforeAll(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('returns the standard envelope for a 404 with a Persian message', () => {
    const { host, statusMock, jsonMock } = createHost();

    filter.catch(new NotFoundException(), host);

    expect(statusMock).toHaveBeenCalledWith(404);
    const body = lastBody(jsonMock);
    expect(body).toMatchObject({
      success: false,
      message: MESSAGES.NOT_FOUND,
      code: ERROR_CODES.NOT_FOUND,
      errors: [],
      path: '/api/v1/unknown',
    });
    expect(typeof body.timestamp).toBe('string');
  });

  it('never leaks an unknown error message or stack for a 500', () => {
    const { host, statusMock, jsonMock } = createHost();

    filter.catch(new Error('secret database password'), host);

    expect(statusMock).toHaveBeenCalledWith(500);
    const body = lastBody(jsonMock);
    expect(body).toMatchObject({
      success: false,
      message: MESSAGES.INTERNAL_SERVER_ERROR,
      code: ERROR_CODES.INTERNAL_SERVER_ERROR,
      errors: [],
    });
    expect(JSON.stringify(body)).not.toContain('secret database password');
    expect(JSON.stringify((Logger.prototype.error as jest.Mock).mock.calls)).not.toContain(
      'secret database password',
    );
  });

  it('preserves an explicit validation payload', () => {
    const { host, statusMock, jsonMock } = createHost();

    filter.catch(
      new BadRequestException({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: MESSAGES.VALIDATION_FAILED,
        errors: [{ field: 'phoneNumber', message: 'قالب شماره تلفن نامعتبر است.' }],
      }),
      host,
    );

    expect(statusMock).toHaveBeenCalledWith(400);
    expect(lastBody(jsonMock)).toMatchObject({
      success: false,
      code: ERROR_CODES.VALIDATION_ERROR,
      message: MESSAGES.VALIDATION_FAILED,
      errors: [{ field: 'phoneNumber', message: 'قالب شماره تلفن نامعتبر است.' }],
    });
  });

  it('preserves an explicit 503 database failure payload', () => {
    const { host, statusMock, jsonMock } = createHost();

    filter.catch(
      new ServiceUnavailableException({
        code: ERROR_CODES.DATABASE_UNAVAILABLE,
        message: MESSAGES.DATABASE_UNAVAILABLE,
      }),
      host,
    );

    expect(statusMock).toHaveBeenCalledWith(503);
    expect(lastBody(jsonMock)).toMatchObject({
      success: false,
      code: ERROR_CODES.DATABASE_UNAVAILABLE,
      message: MESSAGES.DATABASE_UNAVAILABLE,
    });
  });
});
