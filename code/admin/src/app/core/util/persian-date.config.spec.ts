import { TestBed } from '@angular/core/testing';
import { NzDateAdapter } from 'ngx-antd-jalali/core';
import { DateHelperService } from 'ngx-antd-jalali/i18n';
import { describe, expect, it } from 'vitest';
import { PERSIAN_DATE_PROVIDERS } from './persian-date';

describe('lazy feature Persian date configuration', () => {
  it('shares the configured Jalali calendar between the native picker parser and grid', () => {
    TestBed.configureTestingModule({ providers: PERSIAN_DATE_PROVIDERS });
    const adapter = TestBed.inject(NzDateAdapter);
    const date = new Date(1991, 6, 7);

    expect(adapter.getYear(date)).toBe(1370);
    expect(TestBed.inject(DateHelperService).format(date, 'YYYY/MM/DD')).toBe('۱۳۷۰/۰۴/۱۶');
    expect(adapter.getMonth(date)).toBe(3);
  });
});
