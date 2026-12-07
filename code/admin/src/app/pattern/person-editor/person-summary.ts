import { Component, input } from '@angular/core';
import type { PersonResponseDto } from '../../core/api/generated-contracts';
import { PersianDatePipe } from '../../core/pipe/persian-date-pipe';

@Component({
  selector: 'app-person-summary', imports: [PersianDatePipe],
  template: `
    <dl class="grid grid-cols-2 gap-4 leading-normal">
      <dt class="font-medium">نام و نام خانوادگی</dt><dd class="m-0">{{ person().firstName }} {{ person().lastName }}</dd>
      <dt class="font-medium">کد ملی</dt><dd class="m-0" dir="ltr">{{ person().nationalCode }}</dd>
      <dt class="font-medium">نام پدر</dt><dd class="m-0">{{ person().fatherName || '—' }}</dd>
      <dt class="font-medium">شماره همراه</dt><dd class="m-0" dir="ltr">{{ person().phone || '—' }}</dd>
      <dt class="font-medium">جنسیت</dt><dd class="m-0">{{ gender(person().gender) }}</dd>
      <dt class="font-medium">تاریخ تولد</dt><dd class="m-0">{{ person().birthDate ? (person().birthDate | persianDate) : '—' }}</dd>
    </dl>
  `,
})
export class PersonSummary {
  readonly person = input.required<PersonResponseDto>();
  protected gender(value: PersonResponseDto['gender']): string { return value === 'MALE' ? 'مرد' : value === 'FEMALE' ? 'زن' : value === 'OTHER' ? 'سایر' : 'مشخص نشده'; }
}
