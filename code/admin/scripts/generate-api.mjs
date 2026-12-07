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
  else if (schema.type === 'string') result = 'string';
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
    const params = (kind) => {
      const entries = (operation.parameters ?? []).filter((param) => param.in === kind);
      return `{ ${entries.map((param) => `${literal(param.name)}${param.required ? '' : '?'}: ${type(param.schema)};`).join(' ')} }`;
    };
    operations.push({ key: `${method.toUpperCase()} ${path.replace('/api/v1', '')}`, method: method.toUpperCase(), path: path.replace('/api/v1', ''), body: type(body), response: type(response?.content?.['application/json']?.schema), query: params('query'), params: params('path'), permissions: operation['x-required-permissions'] ?? [] });
  }
}
const header = `// این فایل از OpenAPI تولید می‌شود؛ تغییر مستقیم ندهید.\n// SHA256: ${createHash('sha256').update(raw).digest('hex')}\n`;
const schemas = Object.entries(spec.components.schemas).map(([name, schema]) => `export type ${name} = ${type(schema)};`).join('\n');
const interfaces = `export interface ApiOperations {\n${operations.map((op) => `  ${literal(op.key)}: { body: ${op.body}; response: ${op.response}; query: ${op.query}; params: ${op.params} };`).join('\n')}\n}\n`;
const endpoints = `export const API_ENDPOINTS = ${JSON.stringify(Object.fromEntries(operations.map((op) => [op.key, { method: op.method, path: op.path, permissions: op.permissions }])), null, 2)} as const;\n`;
const output = header + schemas + '\n' + interfaces + endpoints;
const destination = resolve(root, 'src/app/core/api/generated-contracts.ts');
if (process.argv.includes('--check')) {
  if (await readFile(destination, 'utf8') !== output) throw new Error('Generated API contracts are stale. Run npm run generate:api.');
} else {
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, output, 'utf8');
}
console.info(`API contracts: ${operations.length} operations, ${Object.keys(spec.components.schemas).length} schemas.`);
