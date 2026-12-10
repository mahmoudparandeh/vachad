import { schemas } from './contract.gen';
import type { ContractSchema, QueryParameter } from './contract-schema';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function readPath(value: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>((current, key) => (isRecord(current) ? current[key] : undefined), value);
}

export function resolveSchema(schema: ContractSchema): ContractSchema {
  if (schema.$ref)
    return {
      ...resolveSchema(schemas[schema.$ref.split('/').at(-1) ?? ''] ?? {}),
      ...schema,
      $ref: undefined,
    };
  if (schema.allOf?.length)
    return schema.allOf.reduce<ContractSchema>(
      (previous, part) => {
        const next = resolveSchema(part);
        return {
          ...previous,
          ...next,
          properties: { ...previous.properties, ...next.properties },
          required: [...(previous.required ?? []), ...(next.required ?? [])],
        };
      },
      { ...schema, allOf: undefined },
    );
  // قرارداد متحد جدید نخستین شکل مستند است؛ شکل‌های قدیمی در SDK باقی می‌مانند.
  if (schema.oneOf?.length && schema.oneOf[0].$ref) return resolveSchema(schema.oneOf[0]);
  return schema;
}

export function validateSchema(
  value: unknown,
  raw: ContractSchema,
  prefix = '',
): Record<string, string> {
  const schema = resolveSchema(raw);
  const errors: Record<string, string> = {};
  const add = (message: string) => {
    errors[prefix || 'form'] = message;
  };
  if (value === null && schema.nullable) return errors;
  if (value === undefined) return errors;
  if (schema.enum && !schema.enum.includes(value as string | number | boolean))
    add('یکی از گزینه‌های مجاز را انتخاب کنید.');
  if (schema.type === 'object' || schema.properties) {
    if (!isRecord(value)) {
      add('ساختار داده معتبر نیست.');
      return errors;
    }
    for (const key of schema.required ?? [])
      if (value[key] === undefined || value[key] === '')
        errors[prefix ? `${prefix}.${key}` : key] = 'این فیلد الزامی است.';
    for (const [key, child] of Object.entries(schema.properties ?? {}))
      Object.assign(errors, validateSchema(value[key], child, prefix ? `${prefix}.${key}` : key));
    if (schema.properties && schema.additionalProperties !== true)
      for (const key of Object.keys(value))
        if (!schema.properties[key])
          errors[prefix ? `${prefix}.${key}` : key] = 'فیلد ناشناخته است.';
  } else if (schema.type === 'string') {
    if (typeof value !== 'string') add('مقدار متنی وارد کنید.');
    else if (schema.minLength && value.length < schema.minLength)
      add(`حداقل ${schema.minLength} نویسه وارد کنید.`);
    else if (schema.maxLength && value.length > schema.maxLength)
      add(`حداکثر ${schema.maxLength} نویسه مجاز است.`);
    else if (
      schema.format === 'uuid' &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
    )
      add('شناسهٔ معتبر انتخاب کنید.');
    else if (
      schema.format === 'date' &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(value) ||
        Number.isNaN(Date.parse(value)) ||
        new Date(value).toISOString().slice(0, 10) !== value)
    )
      add('تاریخ معتبر انتخاب کنید.');
    else if (schema.pattern && !new RegExp(schema.pattern).test(value))
      add('قالب مقدار معتبر نیست.');
  } else if (schema.type === 'boolean' && typeof value !== 'boolean')
    add('مقدار وضعیت معتبر نیست.');
  else if (schema.type === 'array') {
    if (!Array.isArray(value)) add('فهرست معتبر انتخاب کنید.');
    else {
      if (schema.minItems !== undefined && value.length < schema.minItems)
        add(`حداقل ${schema.minItems} گزینه انتخاب کنید.`);
      if (schema.maxItems !== undefined && value.length > schema.maxItems)
        add(`حداکثر ${schema.maxItems} گزینه مجاز است.`);
      if (schema.uniqueItems && new Set(value).size !== value.length)
        add('مقدار تکراری مجاز نیست.');
      if (schema.items)
        value.forEach((item, index) =>
          Object.assign(errors, validateSchema(item, schema.items ?? {}, `${prefix}.${index}`)),
        );
    }
  } else if (schema.type === 'number' || schema.type === 'integer') {
    if (typeof value !== 'number' || !Number.isFinite(value)) add('عدد معتبر وارد کنید.');
    else if (schema.minimum !== undefined && value < schema.minimum)
      add(`حداقل ${schema.minimum} مجاز است.`);
    else if (schema.maximum !== undefined && value > schema.maximum)
      add(`حداکثر ${schema.maximum} مجاز است.`);
  }
  return errors;
}

export function cleanQuery(
  values: Record<string, unknown>,
  allowed: readonly QueryParameter[],
): Record<string, string | number | boolean> {
  const query: Record<string, string | number | boolean> = {};
  for (const parameter of allowed) {
    let value = values[parameter.name];
    if (value === '' || value === null || value === undefined) continue;
    if (parameter.schema.type === 'boolean') {
      if (value === 'true') value = true;
      if (value === 'false') value = false;
    }
    if (parameter.schema.type === 'number' && typeof value === 'string') value = Number(value);
    if (typeof value === 'string') value = value.trim();
    if (
      value !== '' &&
      ['string', 'number', 'boolean'].includes(typeof value) &&
      !Object.keys(validateSchema(value, parameter.schema)).length
    )
      query[parameter.name] = value as string | number | boolean;
  }
  return query;
}
