import { Component, input, model } from '@angular/core';
import { NzDividerComponent } from 'ng-zorro-antd/divider';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { PersianDatePipe } from '../../../../../pattern/date/persian-date-pipe';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { FieldView } from '../../../model/field.model';
import { FieldStatusColorPipe, FieldStatusPipe } from '../../../pipe/field-pipe';

@Component({
  imports: [
    NzDrawerModule,
    NzDividerComponent,
    FieldStatusColorPipe,
    FieldStatusPipe,
    IconComponent,
    PersianDatePipe,
  ],
  selector: 'app-field-info-drawer',
  templateUrl: './field-info-drawer.html',
})
export class FieldInfoDrawer {
  readonly open = model(false);
  readonly field = input<FieldView | null>();

  protected readonly facilities = [{ key: 'hasSportClass', label: 'کلاس ورزشی' }] as const;
}
