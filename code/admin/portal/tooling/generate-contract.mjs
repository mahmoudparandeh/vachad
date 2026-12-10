import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const source = new URL('../../../api/openapi.json', import.meta.url);
const text = await readFile(source, 'utf8');
const spec = JSON.parse(text);
const sdkPath = new URL('../src/app/core/api/generated/sdk.gen.ts', import.meta.url);
const sdk = await readFile(sdkPath, 'utf8');
const functions = [...sdk.matchAll(/export const (\w+) = <ThrowOnError/g)].map((match) => match[1]);
const camel = (id) =>
  id
    .split(/_+/)
    .filter(Boolean)
    .map((part, i) => (i ? part[0].toUpperCase() + part.slice(1) : part))
    .join('');
const contracts = {};
for (const [path, methods] of Object.entries(spec.paths)) {
  for (const [method, operation] of Object.entries(methods)) {
    if (!operation.operationId) continue;
    const name = camel(operation.operationId);
    if (!functions.includes(name)) throw new Error(`Missing generated SDK operation: ${name}`);
    const body = operation.requestBody?.content;
    contracts[name] = {
      path,
      method,
      permissions: operation['x-required-permissions'] ?? [],
      query: operation.parameters?.filter((parameter) => parameter.in === 'query') ?? [],
      body: body?.['application/json']?.schema ?? body?.['multipart/form-data']?.schema,
      binary: Object.values(operation.responses ?? {}).some((response) =>
        Object.keys(response.content ?? {}).some(
          (type) => type === 'application/octet-stream' || type.startsWith('image/'),
        ),
      ),
    };
  }
}
const banner = '// Generated from code/api/openapi.json. Do not edit.\n';
const callers = functions
  .map(
    (name) =>
      `  ${name}: (input: NonNullable<Parameters<typeof sdk.${name}>[0]>) => sdk.${name}({ ...input, throwOnError: true }).then(result => result.data),`,
  )
  .join('\n');
await writeFile(
  new URL('../src/app/core/api/contract.gen.ts', import.meta.url),
  banner +
    `import * as sdk from './generated/sdk.gen';\nimport type { OperationContract, ContractSchema } from './contract-schema';\n` +
    `export const callers = {\n${callers}\n};\n` +
    `export type OperationName = keyof typeof callers;\n` +
    `export type OperationInput<K extends OperationName> = Parameters<(typeof callers)[K]>[0];\n` +
    `export type OperationOutput<K extends OperationName> = Awaited<ReturnType<(typeof callers)[K]>>;\n` +
    `export const contracts: Record<OperationName, OperationContract> = ${JSON.stringify(contracts, null, 2)};\n` +
    `export const schemas: Record<string, ContractSchema> = ${JSON.stringify(spec.components.schemas, null, 2)};\n` +
    `export const contractHash = '${createHash('sha256').update(text).digest('hex')}';\n`,
);
console.info(`Generated ${functions.length} operation adapters and schema metadata.`);
