import {
  afterEveryRender, Component, computed, DestroyRef, ElementRef, inject,
  input, model, output, Renderer2, viewChild, ViewEncapsulation,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormValueControl, transformedValue } from '@angular/forms/signals';
import { NzDateAdapter } from 'ngx-antd-jalali/core';
import { NzDatePickerComponent, NzDatePickerModule } from 'ngx-antd-jalali/date-picker';
import { toEnglishDigits } from '../../core/util/auth.helper';
import { dateFromApi, dateToApi } from '../../core/util/persian-date';

@Component({
  selector: 'app-persian-date-picker',
  imports: [FormsModule, NzDatePickerModule],
  encapsulation: ViewEncapsulation.None,
  styleUrl: './persian-date-picker.css',
  templateUrl: './persian-date-picker.html',
  host: { class: 'block', '(keydown)': 'onKeydown($event)' },
})
export class PersianDatePicker implements FormValueControl<string | null> {
  readonly inputId = input.required<string>();
  readonly describedBy = input('');
  readonly placeholder = input('انتخاب یا ورود تاریخ شمسی');
  readonly ariaLabel = input<string>();
  readonly value = model<string | null>('');
  readonly disabled = input(false);
  readonly readonly = input(false);
  readonly required = input(false);
  readonly invalid = input(false);
  readonly touch = output<void>();
  readonly showError = input(true);
  private readonly adapter = inject(NzDateAdapter);
  private readonly picker = viewChild.required(NzDatePickerComponent);
  protected readonly date = computed(() => dateFromApi(this.value()));
  protected readonly text = transformedValue(this.value, {
    parse: (text: string) => {
      const normalized = toEnglishDigits(text).trim();
      if (!normalized) return { value: '' };
      if (!/^\d{4}\/\d{2}\/\d{2}$/.test(normalized)) {
        return { error: { kind: 'persianDateFormat', message: 'تاریخ را کامل و با قالب مشخص‌شده وارد کنید.' } };
      }
      const date = this.adapter.parse(normalized, 'YYYY/MM/DD');
      return this.adapter.isValid(date)
        ? { value: dateToApi(date) }
        : { error: { kind: 'persianDate', message: 'این تاریخ در تقویم شمسی وجود ندارد.' } };
    },
    format: value => {
      const date = dateFromApi(value);
      return date ? this.adapter.format(date, 'YYYY/MM/DD') : '';
    },
  });
  protected readonly parseError = computed(() => this.text.parseErrors()[0]?.message);
  protected readonly hasError = computed(() => this.invalid() || !!this.parseError());

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const renderer = inject(Renderer2);
    // Normalize before the picker's strict format comparison; it owns the editable input and popup.
    const stopInput = renderer.listen(host, 'input', (event: Event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || this.disabled() || this.readonly()) return;
      this.text.set(input.value);
      const date = this.date();
      if (!this.parseError() && date) input.value = this.adapter.format(date, 'YYYY/MM/DD');
    }, { capture: true });
    const stopBlur = renderer.listen(host, 'focusout', (event: FocusEvent) => {
      if (!(event.target instanceof HTMLInputElement)) return;
      this.touch.emit();
      // NG-ZORRO restores the last valid date on blur. Keep rejected text for correction instead.
      if (this.parseError()) {
        event.stopImmediatePropagation();
        this.picker().close();
      }
    }, { capture: true });
    const stopReadonly = ['click', 'keyup'].map(type => renderer.listen(host, type, (event: Event) => {
      if (this.readonly()) event.stopImmediatePropagation();
    }, { capture: true }));
    inject(DestroyRef).onDestroy(() => { stopInput(); stopBlur(); stopReadonly.forEach(stop => stop()); });
    // The installed picker exposes nzId, but no inputs for these native accessibility attributes.
    afterEveryRender(() => {
      if (this.readonly() || this.disabled()) this.picker().close();
      const input = host.querySelector('input');
      if (!input) return;
      input.dir = 'ltr';
      input.required = this.required();
      input.setAttribute('aria-invalid', String(this.hasError()));
      for (const [key, value] of Object.entries({
        'aria-label': this.ariaLabel(),
        'aria-required': this.required() ? 'true' : null,
        'aria-describedby': [this.describedBy(), this.showError() && this.parseError() ? `${this.inputId()}-parse-error` : ''].filter(Boolean).join(' '),
      })) {
        if (value) input.setAttribute(key, value); else input.removeAttribute(key);
      }
      const clear = host.querySelector<HTMLElement>('.ant-picker-clear');
      if (clear) {
        clear.setAttribute('role', 'button');
        clear.setAttribute('aria-label', 'پاک کردن تاریخ');
        clear.title = 'پاک کردن تاریخ';
        clear.tabIndex = 0;
      }
    });
  }

  protected onDateChange(date: Date | null): void {
    if (this.disabled() || this.readonly()) return;
    this.text.set(date ? this.adapter.format(date, 'YYYY/MM/DD') : '');
    this.touch.emit();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const target = event.target;
    if (!(target instanceof HTMLElement) || this.disabled() || this.readonly()) return;
    if (target.closest('.ant-picker-clear') && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      target.closest<HTMLElement>('.ant-picker-clear')?.click();
    } else if (target instanceof HTMLInputElement) {
      if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); this.touch.emit(); }
      if (event.key === 'Escape') this.picker().close();
      if (event.key === 'ArrowDown') { event.preventDefault(); this.picker().open(); }
    }
  }
}
