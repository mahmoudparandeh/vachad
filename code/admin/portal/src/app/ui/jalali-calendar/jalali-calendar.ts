import { Component, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { disabled, form, FormField, type FormValueControl } from '@angular/forms/signals';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzDateAdapter } from 'ng-zorro-antd/core/time';
import { fromDateOnly, localDateOnly } from './jalali-date-adapter';
import { MAX_JALALI_YEAR, MIN_JALALI_YEAR, parseJalali } from './jalali-date';

@Component({
  selector: 'vc-jalali-calendar',
  imports: [FormField, NzDatePickerModule],
  templateUrl: './jalali-calendar.html',
})
export class JalaliCalendar implements FormValueControl<string> {
  readonly value = model('');
  readonly id = input('jalali-date');
  readonly disabled = input(false);
  readonly validChange = output<boolean>();
  readonly date = signal<Date | null>(null);
  readonly control = form(this.date, (path) => disabled(path, () => this.disabled()));
  readonly error = signal('');
  private readonly adapter = inject(NzDateAdapter);
  readonly outsideRange = (date: Date): boolean => {
    const year = this.adapter.getYear(date);
    return year < MIN_JALALI_YEAR || year > MAX_JALALI_YEAR;
  };
  constructor() {
    effect(() => {
      const value = this.value();
      untracked(() => { if (value !== (this.date() ? localDateOnly(this.date()!) : '')) this.date.set(fromDateOnly(value)); });
    });
    effect(() => {
      const date = this.date();
      untracked(() => {
        const value = date ? localDateOnly(date) : '';
        if (value !== this.value()) this.value.set(value);
      });
    });
  }
  validateText(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    const iso = parseJalali(target.value);
    const valid = !target.value.trim() || !!iso;
    this.error.set(valid ? '' : 'تاریخ شمسی معتبر با قالب سال/ماه/روز وارد کنید.');
    this.validChange.emit(valid);
    if (valid) this.date.set(iso ? fromDateOnly(iso) : null);
  }
}
