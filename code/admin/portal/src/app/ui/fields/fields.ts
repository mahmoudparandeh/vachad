import { Component, effect, input, output, signal, untracked } from '@angular/core';
import { applyEach, disabled, form, FormField } from '@angular/forms/signals';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { JalaliCalendar } from '../jalali-calendar/jalali-calendar';
import type { Field } from './field';

type FieldValue = string | number | boolean | string[] | null;
interface FieldDraft { text: string; choice: string | null; number: number | null; multi: string[] }
function draft(value: unknown): FieldDraft {
  return { text: typeof value === 'string' ? value : '', choice: value == null ? null : String(value),
    number: typeof value === 'number' ? value : null,
    multi: Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [] };
}
function fieldValue(value: unknown): FieldValue {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
    ? value
    : null;
}

@Component({
  selector: 'vc-fields',
  imports: [
    FormField,
    NzInputModule,
    NzInputNumberModule,
    NzSelectModule,
    JalaliCalendar,
  ],
  templateUrl: './fields.html',
})
export class Fields {
  readonly fields = input.required<readonly Field[]>();
  readonly values = input<Record<string, unknown>>({});
  readonly errors = input<Record<string, string>>({});
  readonly prefix = input('field-');
  readonly changed = output<{ key: string; value: FieldValue }>();
  readonly validChange = output<boolean>();
  private readonly invalidDates = signal<readonly string[]>([]);
  dateValidity(key: string, valid: boolean): void {
    this.invalidDates.update((keys) =>
      valid ? keys.filter((item) => item !== key) : [...new Set([...keys, key])],
    );
    this.validChange.emit(this.invalidDates().length === 0);
  }
  readonly model = signal<Record<string, FieldDraft>>({});
  readonly form = form(this.model, (path) => applyEach(path, (field) => disabled(field, ({ key }) =>
    this.fields().find((item) => item.key === key())?.readonly ?? false)));
  constructor() {
    // تغییر طرح یا دادهٔ ورودی، فرم واکنشی را بدون انتشار دوبارهٔ رویداد همگام می‌کند.
    effect(() => {
      const fields = this.fields(),
        values = this.values();
      this.model.set(Object.fromEntries(fields.map((field) => [field.key, draft(values[field.key])])));
    });
    effect(() => {
      const model = this.model();
      untracked(() => {
        for (const field of this.fields()) {
          const item = model[field.key];
          if (!item) continue;
          const value = field.kind === 'number' ? item.number : field.kind === 'multi' ? item.multi
            : ['select', 'boolean'].includes(field.kind) ? item.choice : item.text;
          const raw = this.values()[field.key];
          const original = field.kind === 'boolean' && typeof raw === 'boolean' ? String(raw) : fieldValue(raw);
          if (JSON.stringify(value ?? '') !== JSON.stringify(original ?? (field.kind === 'multi' ? [] : '')))
            this.changed.emit({ key: field.key, value });
        }
      });
    });
  }
  stringValue(value: FieldValue): string {
    return typeof value === 'string' ? value : '';
  }
}
