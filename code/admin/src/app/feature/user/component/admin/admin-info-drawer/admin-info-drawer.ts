import { Component, input, model } from '@angular/core';
import { NzDividerComponent } from 'ng-zorro-antd/divider';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { PersianDatePipe } from '../../../../../core/pipe/persian-date-pipe';
import { IconComponent } from '../../../../../ui/icon/icon.component';
import { UserDto } from '../../../model/user.model';
import { UserStatusColorPipe, UserStatusPipe } from '../../../pipe/user-pipes';

@Component({
  imports: [
    NzDrawerModule,
    NzDividerComponent,
    IconComponent,
    UserStatusPipe,
    UserStatusColorPipe,
    PersianDatePipe,
  ],
  selector: 'app-admin-info-drawer',
  templateUrl: './admin-info-drawer.html',
})
export class AdminInfoDrawer {
  readonly open = model(false);
  readonly user = input<UserDto>();
}
