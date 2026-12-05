import type { CallHandler, ExecutionContext } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Reflector } from '@nestjs/core';
import { lastValueFrom, of } from 'rxjs';

import { MESSAGES } from '@common/constants/messages.fa';
import { ResponseInterceptor } from './response.interceptor';

function createContext(originalUrl = '/api/v1/health', statusCode = 200): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ originalUrl }),
      getResponse: () => ({ statusCode }),
    }),
    getHandler: () => undefined,
    getClass: () => undefined,
  } as unknown as ExecutionContext;
}

function createHandler<T>(value: T): CallHandler<T> {
  return { handle: () => of(value) };
}

describe('ResponseInterceptor', () => {
  const reflector = { getAllAndOverride: jest.fn() } as unknown as Reflector;
  const configService = {
    get: jest.fn().mockReturnValue({ path: 'swagger', enabled: false }),
  } as unknown as ConfigService;

  const interceptor = new ResponseInterceptor<unknown>(reflector, configService);

  beforeEach(() => {
    (reflector.getAllAndOverride as jest.Mock).mockReset();
  });

  it('wraps a plain object in the standard success envelope', async () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue(undefined);

    const result = await lastValueFrom(
      interceptor.intercept(createContext(), createHandler({ status: 'ok' })),
    );

    expect(result).toEqual({
      success: true,
      message: MESSAGES.SUCCESS,
      data: { status: 'ok' },
    });
  });

  it('uses the message supplied by the ResponseMessage metadata', async () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue(MESSAGES.HEALTH_OK);

    const result = await lastValueFrom(
      interceptor.intercept(createContext(), createHandler({ status: 'ok' })),
    );

    expect(result).toMatchObject({ message: MESSAGES.HEALTH_OK });
  });

  it('does not double-wrap an already standard payload', async () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue(undefined);
    const envelope = { success: true, message: 'already', data: { id: 1 } };

    const result = await lastValueFrom(
      interceptor.intercept(createContext(), createHandler(envelope)),
    );

    expect(result).toEqual(envelope);
  });

  it('places arrays inside data without altering them', async () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue(undefined);

    const result = await lastValueFrom(
      interceptor.intercept(createContext(), createHandler([1, 2, 3])),
    );

    expect(result).toEqual({ success: true, message: MESSAGES.SUCCESS, data: [1, 2, 3] });
  });

  it('places primitives inside data without altering them', async () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue(undefined);

    const result = await lastValueFrom(
      interceptor.intercept(createContext(), createHandler('plain')),
    );

    expect(result).toEqual({ success: true, message: MESSAGES.SUCCESS, data: 'plain' });
  });

  it('serializes successful void results as data null', async () => {
    const result = await lastValueFrom(
      interceptor.intercept(createContext(), createHandler(undefined)),
    );
    expect(result).toEqual({ success: true, message: MESSAGES.SUCCESS, data: null });
  });

  it('does not wrap Swagger routes', async () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue(undefined);
    const raw = { openapi: '3.0.0' };

    const result = await lastValueFrom(
      interceptor.intercept(createContext('/swagger-json'), createHandler(raw)),
    );

    expect(result).toEqual(raw);
  });

  it('does not wrap a 204 response', async () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue(undefined);

    const result = await lastValueFrom(
      interceptor.intercept(createContext('/api/v1/items', 204), createHandler(undefined)),
    );

    expect(result).toBeUndefined();
  });
});
