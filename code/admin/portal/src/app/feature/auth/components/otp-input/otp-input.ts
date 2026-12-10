import { afterRenderEffect, Component, input, model, viewChild } from '@angular/core';
import { disabled, form, FormField, type FormValueControl } from '@angular/forms/signals';
import { NzInputOtpComponent } from 'ng-zorro-antd/input';
import { asciiDigits } from '../../../../ui/jalali-calendar/jalali-date';

@Component({
  selector: 'vc-otp-input',
  imports: [FormField, NzInputOtpComponent],
  templateUrl: './otp-input.html',
})
export class OtpInput implements FormValueControl<string> {
  readonly value = model('');
  readonly disabled = input(false);
  readonly invalid = input(false);
  readonly touched = input(false);
  readonly control = form(this.value, (path) => disabled(path, () => this.disabled()));
  readonly formatter = (value: string): string => asciiDigits(value).replace(/\D/g, '');
  private readonly otp = viewChild(NzInputOtpComponent);
  constructor() {
    // نسخهٔ نصب‌شده ورودی‌های داخلی را عمومی می‌کند؛ فقط برچسب و حالت دسترس‌پذیری افزوده می‌شود.
    afterRenderEffect(() => {
      const invalid = this.invalid() && this.touched();
      this.otp()?.otpInputs.forEach((reference, index) => {
        const input: unknown = reference.nativeElement;
        if (!(input instanceof HTMLInputElement)) return;
        input.setAttribute('aria-label', `رقم ${index + 1} کد تأیید`);
        input.setAttribute('inputmode', 'numeric');
        input.setAttribute('autocomplete', index === 0 ? 'one-time-code' : 'off');
        input.setAttribute('aria-invalid', String(invalid));
        input.setAttribute('aria-describedby', invalid ? 'otp-help otp-error' : 'otp-help');
      });
    });
  }
  focus(): void {
    const inputs = this.otp()?.otpInputs.toArray().map((reference) => reference.nativeElement as unknown)
      .filter((element): element is HTMLInputElement => element instanceof HTMLInputElement) ?? [];
    (inputs.find((element) => !/^\d$/.test(this.formatter(element.value))) ?? inputs[0])?.focus();
  }
}
