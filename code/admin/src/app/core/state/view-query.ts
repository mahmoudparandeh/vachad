/** UI query adapter. HTTP serialization belongs exclusively to the generated client. */
export class ViewQuery {
  constructor(private readonly values: object = {}) {}

  get(name: string): string | null {
    const value: unknown = Object.entries(this.values).find(([key]) => key === name)?.[1];
    if (value === undefined || value === null) return null;
    return String(Array.isArray(value) ? value[0] : value);
  }

  getAll(name: string): string[] | null {
    const value: unknown = Object.entries(this.values).find(([key]) => key === name)?.[1];
    if (value === undefined || value === null) return null;
    return (Array.isArray(value) ? value : [value]).map(String);
  }

  has(name: string): boolean { return Object.entries(this.values).some(([key, value]) => key === name && value !== undefined && value !== null); }
}

/** Accepts query readers used by retained import/export integrations as well as UI state. */
export function viewQuery(value: object = {}): Pick<ViewQuery, 'get' | 'getAll' | 'has'> {
  if ('get' in value && typeof value.get === 'function' && 'getAll' in value && typeof value.getAll === 'function' && 'has' in value && typeof value.has === 'function') {
    return value as Pick<ViewQuery, 'get' | 'getAll' | 'has'>;
  }
  return new ViewQuery(value);
}
