import { TestBed } from '@angular/core/testing';
import { JalaliCalendar } from './jalali-calendar';
import { provideNzDateAdapter } from 'ng-zorro-antd/core/time';
import { provideNzI18n, fa_IR } from 'ng-zorro-antd/i18n';
import { JalaliDateAdapter } from './jalali-date-adapter';
describe('Jalali calendar interaction', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [provideNzDateAdapter(JalaliDateAdapter), provideNzI18n(fa_IR)],
    }),
  );
  it('uses the NG-ZORRO picker so keyboard and popup behavior come from the library', async () => {
    const fixture = TestBed.createComponent(JalaliCalendar);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('nz-date-picker')).not.toBeNull();
  });
  it('emits a Gregorian date-only value after typing a Persian date', async () => {
    const fixture = TestBed.createComponent(JalaliCalendar);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const input = root.querySelector<HTMLInputElement>('input')!;
    input.value = '۱۴۰۳/۰۱/۰۱';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe('2024-03-20');
  });
  it('shows an error for a date that is absent from the Persian calendar', async () => {
    const fixture = TestBed.createComponent(JalaliCalendar);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const input = root.querySelector<HTMLInputElement>('input')!;
    input.value = '۱۴۰۰/۱۲/۳۰';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('معتبر');
  });
});
