import { contracts, type OperationName } from '../api/contract.gen';
import type { ContractSchema } from '../api/contract-schema';
import { isRecord, readPath, resolveSchema } from '../api/schema-tools';

// توصیفگر مستقل از رابط با قرارداد عمومی میدان‌ها سازگار است.
export interface EditorField {
  key: string;
  section: string;
  kind: 'text' | 'number' | 'boolean' | 'select' | 'multi' | 'date' | 'textarea';
  required: boolean;
  help?: string;
  nullable?: boolean;
  defaultValue?: unknown;
  enum?: readonly (string | number | boolean)[];
  schema: ContractSchema;
}
export function editorFields(raw: ContractSchema, prefix = '', section = ''): EditorField[] {
  const schema = resolveSchema(raw);
  return Object.entries(schema.properties ?? {}).flatMap(([name, child]) => {
    const resolved = resolveSchema(child);
    const key = prefix ? `${prefix}.${name}` : name;
    if (resolved.deprecated || name === 'personId') return [];
    if (resolved.properties) return editorFields(resolved, key, name);
    const kind =
      resolved.format === 'date'
        ? 'date'
        : resolved.type === 'boolean'
          ? 'boolean'
          : resolved.enum
            ? 'select'
            : resolved.type === 'array'
              ? 'multi'
              : resolved.type === 'number'
                ? 'number'
                : name === 'description' || name === 'message'
                  ? 'textarea'
                  : 'text';
    return [
      {
        key,
        section,
        kind,
        required: schema.required?.includes(name) ?? false,
        help: resolved.description,
        nullable: resolved.nullable,
        defaultValue: resolved.default,
        enum: resolved.enum,
        schema: resolved,
      },
    ];
  });
}
export function formValues(operation: OperationName, source?: unknown): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const field of editorFields(contracts[operation].body ?? {})) {
    let value = readPath(source, field.key);
    if (value === undefined && field.key.startsWith('user.'))
      value = readPath(source, field.key.slice(5));
    if (value === undefined && field.key.startsWith('personnel.'))
      value = readPath(source, field.key.slice(10));
    if (value === undefined && field.key.startsWith('companion.'))
      value = readPath(source, field.key.slice(10));
    if (field.key.endsWith('roleIds')) {
      const roles = readPath(source, 'roles');
      if (Array.isArray(roles)) value = roles.map((role) => readPath(role, 'id'));
    }
    if (field.key === 'representatives' && Array.isArray(value))
      value = value.map((item) => readPath(item, 'id'));
    values[field.key] = value ?? field.defaultValue ?? (field.kind === 'multi' ? [] : '');
  }
  return values;
}
export function formBody(
  operation: OperationName,
  values: Record<string, unknown>,
  original?: Record<string, unknown>,
): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const field of editorFields(contracts[operation].body ?? {})) {
    let value = values[field.key];
    if (original && JSON.stringify(original[field.key]) === JSON.stringify(value)) continue;
    if (value === '' || value === undefined || value === null) {
      if (original && field.nullable && original[field.key] !== '') value = null;
      else continue;
    }
    if (field.kind === 'boolean' && typeof value === 'string') value = value === 'true';
    if (field.kind === 'number' && typeof value === 'string') value = Number(value);
    const keys = field.key.split('.');
    let parent = body;
    for (const key of keys.slice(0, -1)) {
      if (!isRecord(parent[key])) parent[key] = {};
      parent = parent[key] as Record<string, unknown>;
    }
    parent[keys.at(-1) ?? field.key] = value;
  }
  return body;
}
