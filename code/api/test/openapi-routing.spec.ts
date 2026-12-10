import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { OpenAPIObject } from '@nestjs/swagger';

const document = JSON.parse(readFileSync(resolve('openapi.json'), 'utf8')) as OpenAPIObject;
const operations = Object.entries(document.paths).flatMap(([path, item]) =>
  (['get', 'post', 'patch', 'put', 'delete'] as const).flatMap((method) =>
    item?.[method] ? [{ path, method, operation: item[method] }] : [],
  ),
);

describe('Generated route namespaces', () => {
  it.each(operations)(
    'keeps $method $path in its documented responsibility',
    ({ path, operation }) => {
      const tags = operation.tags ?? [];
      const isWebsite = tags.includes('احراز هویت وب‌سایت');
      const isHealth = tags.includes('سلامت سرویس');
      const isPublicFile = path === '/api/v1/files/public/{filename}';

      expect(path.startsWith('/api/v1/admin/') || isWebsite || isHealth || isPublicFile).toBe(true);
      expect(path).not.toContain('/admin/admin/');
    },
  );

  it('keeps exactly the website, public file and health operations outside admin scope', () => {
    const nonAdmin = operations.filter(({ path }) => !path.startsWith('/api/v1/admin/'));

    expect(nonAdmin).toHaveLength(16);
    expect(new Set(nonAdmin.map(({ path }) => path.split('/')[3]))).toEqual(
      new Set(['website', 'files', 'health']),
    );
    expect(document.paths['/api/v1/website/auth/identify']?.post).toBeDefined();
    expect(document.paths['/api/v1/files/public/{filename}']?.get).toBeDefined();
    expect(document.paths['/api/v1/health']?.get).toBeDefined();
  });
});
