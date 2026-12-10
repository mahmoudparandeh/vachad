import { TestBed } from '@angular/core/testing';
import { Fields } from './fields';
import { buildField } from '../testing/factories';
import { provideNzDateAdapter } from 'ng-zorro-antd/core/time';
import { JalaliDateAdapter } from '../jalali-calendar/jalali-date-adapter';

describe('Schema driven reactive fields', () => {
  it('emits only the text the user changed and preserves an unchanged false filter', async () => {
    const fixture = TestBed.createComponent(Fields);
    fixture.componentRef.setInput('fields', [
      buildField(),
      buildField({ key: 'status', label: 'وضعیت', kind: 'boolean' }),
    ]);
    fixture.componentRef.setInput('values', { name: 'قدیم', status: false });
    const changes: unknown[] = [];
    fixture.componentInstance.changed.subscribe((value) => changes.push(value));
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const input = root.querySelector<HTMLInputElement>('input[id="field-name"]')!;
    input.value = 'تازه';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(changes).toEqual([{ key: 'name', value: 'تازه' }]);
  });
  it('restores incoming editor values without emitting user changes', async () => {
    const fixture = TestBed.createComponent(Fields);
    fixture.componentRef.setInput('fields', [buildField()]);
    const changes: unknown[] = [];
    fixture.componentInstance.changed.subscribe((value) => changes.push(value));
    fixture.componentRef.setInput('values', { name: 'بازیابی‌شده' });
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector<HTMLInputElement>('input')?.value).toBe('بازیابی‌شده');
    expect(changes).toEqual([]);
  });
  it('exposes invalid Jalali typing to the owning editor', async () => {
    TestBed.configureTestingModule({ providers: [provideNzDateAdapter(JalaliDateAdapter)] });
    const fixture = TestBed.createComponent(Fields);
    fixture.componentRef.setInput('fields', [buildField({ kind: 'date' })]);
    const validity: boolean[] = [];
    fixture.componentInstance.validChange.subscribe((value) => validity.push(value));
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const input = root.querySelector<HTMLInputElement>('input')!;
    input.value = '۱۴۰۰/۱۲/۳۰';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('معتبر');
    expect(validity.at(-1)).toBe(false);
  });
});
