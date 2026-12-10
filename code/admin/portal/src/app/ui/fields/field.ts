export interface FieldOption {
  value: string;
  label: string;
}
export interface Field {
  key: string;
  label: string;
  section?: string;
  kind: 'text' | 'number' | 'boolean' | 'select' | 'multi' | 'date' | 'textarea';
  required?: boolean;
  help?: string;
  nullable?: boolean;
  defaultValue?: unknown;
  options?: readonly FieldOption[];
  readonly?: boolean;
}
