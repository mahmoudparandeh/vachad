import { Component, computed, inject, signal } from '@angular/core';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { AdminContainer } from '../../component/admin/admin-container/admin-container';
import { PersonnelContainer } from '../../component/personnel/personnel-container/personnel-container';
import { SessionService } from '../../../../core/service/session.service';

@Component({
  imports: [NzTabsModule, PersonnelContainer, AdminContainer],
  selector: 'app-user-management',
  templateUrl: './user-management.html',
})
export class UserManagement {
  private readonly session = inject(SessionService);
  readonly tabs = computed(() => [
    { key: 'admin', label: 'کاربران پنل مدیریت', permission: 'users.read' },
    { key: 'personnel', label: 'پرسنل و همراهان', permission: 'personnel.read' },
    { key: 'user', label: 'کاربران سایت (فاقد API مدیریت)', permission: 'users.read' },
  ].filter((tab) => this.session.hasPermission(tab.permission)));

  selectedIndex = signal(0);
}
