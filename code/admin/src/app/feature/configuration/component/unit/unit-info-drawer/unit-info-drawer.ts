import { Component, input, model } from '@angular/core';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { PersianDatePipe } from '../../../../../pattern/date/persian-date-pipe';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { UnitView } from '../../../model/unit.model';
import { UnitStatusColorPipe, UnitStatusPipe } from '../../../pipe/unit-pipes';

@Component({
  imports: [
    NzDrawerModule,
    IconComponent,
    NzDividerModule,
    PersianDatePipe,
    UnitStatusPipe,
    UnitStatusColorPipe,
  ],
  selector: 'app-unit-info-drawer',
  templateUrl: './unit-info-drawer.html',
})
export class UnitInfoDrawer {
  readonly open = model(false);
  readonly unit = input<UnitView>();
}
