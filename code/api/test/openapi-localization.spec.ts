import type { OpenAPIObject } from '@nestjs/swagger';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const document = JSON.parse(
  readFileSync(resolve(__dirname, '../openapi.json'), 'utf8'),
) as OpenAPIObject;

function documentationProse(value: unknown): string[] {
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, entry]) =>
    ['summary', 'description'].includes(key) && typeof entry === 'string' && entry.trim()
      ? [entry]
      : documentationProse(entry),
  );
}

describe('Generated OpenAPI localization', () => {
  it('labels every operation with a single Persian section and keeps authentication contexts distinct', () => {
    const operations = Object.values(document.paths).flatMap((item) =>
      (['get', 'post', 'patch', 'put', 'delete', 'head', 'options', 'trace'] as const).flatMap(
        (method) => (item?.[method] ? [item[method]] : []),
      ),
    );
    const tags = operations.flatMap((operation) => operation.tags ?? []);

    expect(operations.map((operation) => operation.tags?.length)).toEqual(Array(115).fill(1));
    expect(tags.filter((tag) => !/^[\p{Script=Arabic}\s\u200c]+$/u.test(tag))).toEqual([]);
    expect([...new Set(tags)].sort()).toEqual(
      [
        'احراز هویت مدیران',
        'احراز هویت وب‌سایت',
        'فایل‌ها',
        'نقش‌ها',
        'دسترسی‌ها',
        'کاربران',
        'اشخاص',
        'سلامت سرویس',
        'شهرها',
        'واحدها',
        'سمت‌ها',
        'فیلدها',
        'شرکت‌ها',
        'مدیریت پرسنل',
         'همراهان پرسنل',
         'پیامک',
      ].sort(),
    );
    expect((document.tags ?? []).filter(({ name }) => !tags.includes(name))).toEqual([]);
  });

  it('uses Persian prose for every nonempty documentation summary and description', () => {
    expect(documentationProse(document).filter((text) => !/\p{Script=Arabic}/u.test(text))).toEqual(
      [],
    );
  });
});
