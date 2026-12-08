import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const raw = await readFile(resolve(root, '../api/openapi.json'), 'utf8');
const spec = JSON.parse(raw);
const literal = (value) => JSON.stringify(value);
function type(schema = {}) {
  let result;
  if (schema.$ref) result = schema.$ref.split('/').at(-1);
  else if (schema.enum) result = schema.enum.map(literal).join(' | ');
  else if (schema.properties) {
    result = `{ ${Object.entries(schema.properties).map(([key, value]) => `${literal(key)}${schema.required?.includes(key) ? '' : '?'}: ${type(value)};`).join(' ')} }`;
  } else if (schema.type === 'array') result = `Array<${type(schema.items)}>`;
  else if (schema.type === 'string') result = schema.format === 'binary' ? 'Blob' : 'string';
  else if (['number', 'integer'].includes(schema.type)) result = 'number';
  else if (schema.type === 'boolean') result = 'boolean';
  else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') result = `Record<string, ${type(schema.additionalProperties)}>`;
  else result = 'unknown';
  if (schema.allOf) result = [result, ...schema.allOf.map(type)].filter((value) => value !== 'unknown').join(' & ') || 'unknown';
  // Required/not-only branches express constraints on the same object, not new shapes.
  const variants = schema.oneOf ?? schema.anyOf;
  if (variants?.some((item) => item.$ref || item.properties || item.type || item.allOf)) {
    const union = variants.map(type).join(' | ');
    result = result === 'unknown' ? `(${union})` : `${result} & (${union})`;
  }
  return schema.nullable ? `(${result}) | null` : result;
}
const methods = new Set(['get', 'post', 'put', 'patch', 'delete']);
const operations = [];
for (const [path, entries] of Object.entries(spec.paths)) {
  for (const [method, operation] of Object.entries(entries)) {
    if (!methods.has(method)) continue;
    const response = Object.entries(operation.responses).find(([status]) => /^2\d\d$/.test(status))?.[1];
    const body = operation.requestBody?.content?.['application/json']?.schema;
    const multipart = operation.requestBody?.content?.['multipart/form-data'];
    const binary = !!response?.content?.['application/octet-stream'];
    const params = (kind) => {
      const entries = (operation.parameters ?? []).filter((param) => param.in === kind);
      return `{ ${entries.map((param) => `${literal(param.name)}${param.required ? '' : '?'}: ${type(param.schema)};`).join(' ')} }`;
    };
    operations.push({ key: `${method.toUpperCase()} ${path.replace('/api/v1', '')}`, method: method.toUpperCase(), path: path.replace('/api/v1', ''), body: body ? type(body) : multipart ? type(multipart.schema) : 'never', multipart: body && multipart ? type(multipart.schema) : 'never', bodyEncoding: !body && multipart ? 'multipart' : 'json', response: binary ? 'Blob' : type(response?.content?.['application/json']?.schema), responseType: binary ? 'blob' : 'json', query: params('query'), params: params('path'), permissions: operation['x-required-permissions'] ?? [] });
  }
}
const header = `// این فایل از OpenAPI تولید می‌شود؛ تغییر مستقیم ندهید.\n// SHA256: ${createHash('sha256').update(raw).digest('hex')}\n`;
const schemas = Object.entries(spec.components.schemas).map(([name, schema]) => `export type ${name} = ${type(schema)};`).join('\n');
const interfaces = `export interface ApiOperations {\n${operations.map((op) => `  ${literal(op.key)}: { body: ${op.body}; multipart: ${op.multipart}; response: ${op.response}; query: ${op.query}; params: ${op.params} };`).join('\n')}\n}\n`;
const endpoints = `export const API_ENDPOINTS = ${JSON.stringify(Object.fromEntries(operations.map((op) => [op.key, { method: op.method, path: op.path, bodyEncoding: op.bodyEncoding, responseType: op.responseType, permissions: op.permissions }])), null, 2)} as const;\n`;
const output = header + schemas + '\n' + interfaces + endpoints;
const client = header + `import { HttpContext } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { API_ENDPOINTS, ApiOperations } from './generated-contracts';
import { HttpTransport } from './http-transport';

type Operation = keyof ApiOperations;
type RequiredKeys<T> = { [P in keyof T]-?: {} extends Pick<T, P> ? never : P }[keyof T];
type DefaultBody<K extends Operation> = [ApiOperations[K]['body']] extends [never] ? { body?: never } : { body: ApiOperations[K]['body']; encoding?: never };
type Body<K extends Operation> = [ApiOperations[K]['multipart']] extends [never] ? DefaultBody<K> : DefaultBody<K> | { body: ApiOperations[K]['multipart']; encoding: 'multipart' };
type Parameters<K extends Operation> = keyof ApiOperations[K]['params'] extends never ? { params?: never } : { params: ApiOperations[K]['params'] };
type Query<K extends Operation> = RequiredKeys<ApiOperations[K]['query']> extends never ? { query?: ApiOperations[K]['query'] } : { query: ApiOperations[K]['query'] };
export type ApiRequestOptions<K extends Operation> = Body<K> & Parameters<K> & Query<K> & { context?: HttpContext };
type Arguments<K extends Operation> = RequiredKeys<ApiRequestOptions<K>> extends never ? [options?: ApiRequestOptions<K>] : [options: ApiRequestOptions<K>];

@Service()
export class ApiClient {
  private readonly transport = inject(HttpTransport);
  request<K extends Operation>(operation: K, ...args: Arguments<K>) {
    return this.transport.request<ApiOperations[K]['response']>(API_ENDPOINTS[operation], args[0]);
  }
  requestEvents<K extends Operation>(operation: K, ...args: Arguments<K>) {
    return this.transport.events<ApiOperations[K]['response']>(API_ENDPOINTS[operation], args[0]);
  }
}
`;
for (const [name, content] of [['generated-contracts.ts', output], ['api-client.ts', client]]) {
  const destination = resolve(root, 'src/app/core/api', name);
  if (process.argv.includes('--check')) {
    if (await readFile(destination, 'utf8') !== content) throw new Error(`Generated API file ${name} is stale. Run npm run generate:api.`);
  } else {
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, content, 'utf8');
  }
}
console.info(`API contracts: ${operations.length} operations, ${Object.keys(spec.components.schemas).length} schemas.`);
