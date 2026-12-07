import { Component, inject } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { CounterStore } from './store/counter.store';

@Component({
  selector: 'app-ngzorro-demo',
  imports: [NzButtonModule, NzCardModule, NzIconModule, NzSelectModule],
  template: `
    <div class="min-h-screen bg-gray-50 p-8">
      <nz-card
        [nzTitle]="'نمایشگر زنگ زورو'"
        [nzBodyStyle]="{ padding: '24px' }"
        class="max-w-md mx-auto shadow-lg"
      >
        <div class="flex flex-col items-center space-y-6">
          <nz-icon nzType="star" nzTheme="fill" class="text-yellow-400 h-8 w-8" />

          <p class="text-gray-600">شمارنده {{ store.isEven() ? 'زوج' : 'فردي' }} است</p>

          <p class="text-sm text-gray-500 mt-4 ps-4">{{ store.countText() }}</p>

          <div class="flex gap-4">
            <button nz-button nzType="primary" class="rounded-full" (click)="store.increment()">
              افزودن
            </button>
            <button nz-button nzType="default" (click)="store.decrement()">کاهش</button>
          </div>

          <nz-select
            nzPlaceHolder="انتخاب گزینه"
            class="w-full"
            [nzDropdownMatchSelectWidth]="false"
          >
            <nz-option nzValue="1" nzLabel="گزینه اول"></nz-option>
            <nz-option nzValue="2" nzLabel="گزینه دوم"></nz-option>
            <nz-option nzValue="3" nzLabel="گزینه سوم"></nz-option>
          </nz-select>
        </div>
      </nz-card>
    </div>
  `,
})
export class NgzorroDemoComponent {
  protected readonly store = inject(CounterStore);
}
