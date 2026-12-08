import { Component, input, model } from '@angular/core';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { PersianDatePipe } from '../../../../../pattern/date/persian-date-pipe';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { RoleView } from '../../../model/role.model';
import { PermissionNamePipe, RoleStatusColorPipe, RoleStatusPipe } from '../../../pipe/role-pipes';

@Component({
  imports: [
    NzDrawerModule,
    IconComponent,
    NzDividerModule,
    PersianDatePipe,
    RoleStatusPipe,
    RoleStatusColorPipe,
    PermissionNamePipe,
  ],
  selector: 'app-role-info-drawer',
  templateUrl: './role-info-drawer.html',
})
export class RoleInfoDrawer {
  readonly open = model(false);
  readonly role = input<RoleView>();
}
