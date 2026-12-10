import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import {
  callers,
  contracts,
  type OperationInput,
  type OperationName,
  type OperationOutput,
} from './contract.gen';
import { createClient } from './generated/client';
import { AppError } from './app-error';
import { cleanQuery, validateSchema } from './schema-tools';
import { API_ENVIRONMENT, apiBaseUrl } from './api-config';

@Service()
export class Gateway {
  private readonly environment = inject(API_ENVIRONMENT);
  private readonly client = createClient({ httpClient: inject(HttpClient) });

  call<K extends OperationName>(
    operation: K,
    input: OperationInput<K>,
  ): Promise<OperationOutput<K>> {
    // ارتباط کلید generic و اتحاد تابع‌های تولیدشده در نوع‌اسکریپت قابل استنتاج نیست.
    // هر دو طرف این فراخوانی از یک نگاشت تولیدشده می‌آیند.
    const invoke = callers[operation] as (
      options: OperationInput<K>,
    ) => Promise<OperationOutput<K>>;
    return invoke({ ...input, client: this.client, baseUrl: apiBaseUrl(this.environment) });
  }

  dynamic(
    operation: OperationName,
    input: {
      body?: unknown;
      path?: Record<string, string>;
      query?: Record<string, unknown>;
      headers?: Record<string, string>;
    },
  ): Promise<unknown> {
    const contract = contracts[operation];
    if (contract.body && input.body !== undefined) {
      const errors = validateSchema(input.body, contract.body);
      if (Object.keys(errors).length)
        throw new AppError(
          'VALIDATION_ERROR',
          400,
          'اطلاعات فرم را بررسی کنید.',
          Object.entries(errors).map(([field, message]) => ({ field, message })),
        );
    }
    const parameters = {
      ...input,
      query: input.query ? cleanQuery(input.query, contract.query) : undefined,
    };
    // فرم پویا پیش از این مرز با schema تولیدشدهٔ OpenAPI بررسی می‌شود.
    return this.call(operation, parameters as OperationInput<OperationName>);
  }

  async privateFile(id: string): Promise<Blob> {
    // برای پاسخ باینری قرارداد، نوع پاسخ HttpRequest در SDK تولیدشده تنظیم می‌شود.
    const options = { path: { id }, responseType: 'blob', client: this.client };
    const data: unknown = await this.call('getApiV1AdminFilesPrivateId', options);
    if (!(data instanceof Blob))
      throw new AppError('INVALID_FILE_RESPONSE', 500, 'پاسخ دانلود فایل معتبر نیست.');
    return data;
  }
  async publicFile(filename: string): Promise<Blob> {
    const options = { path: { filename }, responseType: 'blob', client: this.client };
    const data: unknown = await this.call('getApiV1FilesPublicFilename', options);
    if (!(data instanceof Blob))
      throw new AppError('INVALID_FILE_RESPONSE', 500, 'پاسخ دانلود فایل معتبر نیست.');
    return data;
  }
}
