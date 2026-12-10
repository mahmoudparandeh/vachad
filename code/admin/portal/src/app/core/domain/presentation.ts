import { isRecord } from '../api/schema-tools';
import { label, valueLabels } from './catalog';
export function display(value: unknown, key = ''): string {
  if (value === null || value === undefined || value === '') return '—';
  if (Array.isArray(value)) return value.map((item) => display(item)).join('، ') || '—';
  if (isRecord(value))
    return String(
      value['name'] ?? [value['firstName'], value['lastName']].filter(Boolean).join(' ') ?? '—',
    );
  if (typeof value === 'boolean') return value ? 'بله / فعال' : 'خیر / غیرفعال';
  if (typeof value === 'string' && /(At|Date)$/.test(key) && !Number.isNaN(Date.parse(value)))
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(new Date(value));
  return valueLabels[String(value)] ?? String(value);
}
export function details(
  value: unknown,
  prefix = '',
  depth = 0,
): { key: string; label: string; value: string }[] {
  if (!isRecord(value) || depth > 2) return [];
  return Object.entries(value).flatMap(([key, item]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (key === 'children') return [];
    if (isRecord(item)) return details(item, path, depth + 1);
    return [{ key: path, label: label(key), value: display(item, key) }];
  });
}
