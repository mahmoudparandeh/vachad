import { Component, input, model } from '@angular/core';
import { NzDividerComponent } from 'ng-zorro-antd/divider';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { PersianDatePipe } from '../../../../../pattern/date/persian-date-pipe';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { PersonnelView } from '../../../model/personnel.model';
import {
  OrgStatusColorPipe,
  OrgStatusPipe,
  PersonnelStatusColorPipe,
  PersonnelStatusPipe,
} from '../../../pipe/personnel-pipes';

@Component({
  selector: 'app-personnel-info-drawer',
  imports: [
    NzDrawerModule,
    NzDividerComponent,
    IconComponent,
    PersianDatePipe,
    OrgStatusPipe,
    OrgStatusColorPipe,
    PersonnelStatusPipe,
    PersonnelStatusColorPipe,
  ],
  templateUrl: './personnel-info-drawer.html',
})
export class PersonnelInfoDrawer {
  readonly open = model(false);
  readonly personnel = input<PersonnelView>();
}
