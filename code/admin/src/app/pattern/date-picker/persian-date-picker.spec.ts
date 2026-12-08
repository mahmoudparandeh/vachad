import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, expect, it } from 'vitest';
import { PERSIAN_DATE_PROVIDERS } from '../../core/util/persian-date';
import { PersianDatePicker } from './persian-date-picker';

async function openCalendar(value: string | null) {
  TestBed.configureTestingModule({
    imports: [PersianDatePicker],
    providers: [provideHttpClient(), provideHttpClientTesting(), ...PERSIAN_DATE_PROVIDERS],
  });
  const fixture = TestBed.createComponent(PersianDatePicker);
  fixture.componentRef.setInput('inputId', 'birth-date');
  fixture.componentRef.setInput('value', value);
  await fixture.whenStable();
  const input: HTMLInputElement = fixture.nativeElement.querySelector('nz-date-picker input');
  input.click();
  await fixture.whenStable();
  return { fixture, input, calendar: document.querySelector('.ant-picker-dropdown')! };
}

function typeDate(input: HTMLInputElement, text: string) {
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function enter(input: HTMLInputElement) {
  const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
  input.dispatchEvent(event);
  input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', keyCode: 13, bubbles: true }));
  return event;
}

describe('PersianDatePicker native input and calendar', () => {
  it.each(['1370/04/16', '۱۳۷۰/۰۴/۱۶', '١٣٧٠/٠٤/١٦'])(
    'types %s through the native input and commits without submitting', async text => {
      const { fixture, input, calendar } = await openCalendar('');
      typeDate(input, text);
      await fixture.whenStable();
      expect(fixture.componentInstance.value()).toBe('1991-07-07');
      expect(calendar.querySelector('.ant-picker-cell-selected')?.textContent?.trim()).toBe('16');
      expect(calendar.querySelector('.ant-picker-header-view')?.textContent).toContain('تیر');

      expect(enter(input).defaultPrevented).toBe(true);
      await fixture.whenStable();
      expect(input.value).toBe('۱۳۷۰/۰۴/۱۶');
    },
  );

  it.each([
    ['1370/04/', 'تاریخ را کامل و با قالب مشخص‌شده وارد کنید.'],
    ['1402/07/31', 'این تاریخ در تقویم شمسی وجود ندارد.'],
    ['1404/12/30', 'این تاریخ در تقویم شمسی وجود ندارد.'],
    ['1402/13/01', 'این تاریخ در تقویم شمسی وجود ندارد.'],
    ['1402/00/01', 'این تاریخ در تقویم شمسی وجود ندارد.'],
    ['1402/01/00', 'این تاریخ در تقویم شمسی وجود ندارد.'],
    ['not a date', 'تاریخ را کامل و با قالب مشخص‌شده وارد کنید.'],
    ['۱۳۷۰/۰۴/', 'تاریخ را کامل و با قالب مشخص‌شده وارد کنید.'],
    ['۱۴۰۴/۱۲/۳۰', 'این تاریخ در تقویم شمسی وجود ندارد.'],
  ])('preserves rejected text %s and its error on blur', async (text, message) => {
    const { fixture, input } = await openCalendar('1990-01-02');
    typeDate(input, text);
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await fixture.whenStable();

    expect(input.value).toBe(text);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(fixture.componentInstance.value()).toBe('1990-01-02');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toBe(message);
  });

  it.each([
    ['1402/06/31', '2023-09-22'], ['1402/07/30', '2023-10-22'],
    ['1403/12/30', '2025-03-20'], ['1404/12/29', '2026-03-20'],
  ])('accepts the real last Jalali day %s as %s', async (text, api) => {
    const { fixture, input } = await openCalendar('');
    typeDate(input, text);
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(api);
    expect(input.getAttribute('aria-invalid')).toBe('false');
  });

  it('clears a date and an incomplete draft using the native clear action from the keyboard', async () => {
    const { fixture, input } = await openCalendar('1990-01-02');
    typeDate(input, '1370/');
    await fixture.whenStable();
    const clear: HTMLElement = fixture.nativeElement.querySelector('[role="button"][aria-label="پاک کردن تاریخ"]');
    expect(clear.tabIndex).toBe(0);
    clear.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(input.value).toBe('');
    expect(fixture.componentInstance.value()).toBe('');
    expect(input.getAttribute('aria-invalid')).toBe('false');
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });

  it.each(['disabled', 'readonly'])('locks typing, popup and clear when %s', async state => {
    const { fixture, input } = await openCalendar('1990-01-02');
    fixture.componentRef.setInput(state, true);
    await fixture.whenStable();
    expect(input[state === 'disabled' ? 'disabled' : 'readOnly']).toBe(true);
    expect(fixture.nativeElement.querySelector('.ant-picker-clear')).toBeNull();
    expect(document.querySelector('.ant-picker-dropdown')).toBeNull();
  });

  it('opens with ArrowDown and dismisses with Escape while keeping the native input focused', async () => {
    const { fixture, input } = await openCalendar('1990-01-02');
    input.focus();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(document.querySelector('.ant-picker-dropdown')).toBeNull();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(document.querySelector('.ant-picker-dropdown')).not.toBeNull();
    expect(document.activeElement).toBe(input);
  });

  it.each(['', null])('allows optional value %j and retains label/help associations', async value => {
    const { fixture, input } = await openCalendar(value);
    fixture.componentRef.setInput('describedBy', 'date-help');
    fixture.componentRef.setInput('ariaLabel', 'تاریخ تولد');
    await fixture.whenStable();
    expect(input.id).toBe('birth-date');
    expect(input.value).toBe('');
    expect(input.required).toBe(false);
    expect(input.hasAttribute('aria-required')).toBe(false);
    expect(input.getAttribute('aria-invalid')).toBe('false');
    expect(input.getAttribute('aria-describedby')).toBe('date-help');
    expect(input.getAttribute('aria-label')).toBe('تاریخ تولد');
  });

  it.each([
    ['1990-01-02', '۱۳۶۸/۱۰/۱۲', 30, '12'],
    ['2023-09-22', '۱۴۰۲/۰۶/۳۱', 31, '31'],
    ['2023-10-22', '۱۴۰۲/۰۷/۳۰', 30, '30'],
    ['2025-03-20', '۱۴۰۳/۱۲/۳۰', 30, '30'],
    ['2026-03-20', '۱۴۰۴/۱۲/۲۹', 29, '29'],
  ])('prefills %s with its actual Jalali grid and selected day', async (api, display, days, selected) => {
    const { input, calendar } = await openCalendar(api);
    expect(input.value).toBe(display);
    expect(calendar.querySelectorAll('.ant-picker-cell-in-view')).toHaveLength(days);
    expect(calendar.querySelector('.ant-picker-cell-selected')?.textContent?.trim()).toBe(selected);
  });

  it('navigates native months and selects the correct Gregorian date', async () => {
    const { fixture, input, calendar } = await openCalendar('2023-09-22');
    calendar.querySelector<HTMLButtonElement>('.ant-picker-header-next-btn')!.click();
    await fixture.whenStable();
    expect(calendar.querySelector('.ant-picker-header-view')?.textContent).toContain('مهر');
    expect(calendar.querySelectorAll('.ant-picker-cell-in-view')).toHaveLength(30);
    const lastDay = Array.from(calendar.querySelectorAll<HTMLElement>('.ant-picker-cell-in-view'))
      .find(cell => cell.textContent?.trim() === '30')!;
    lastDay.click();
    await fixture.whenStable();
    expect(input.value).toBe('۱۴۰۲/۰۷/۳۰');
    expect(fixture.componentInstance.value()).toBe('2023-10-22');
  });
});
