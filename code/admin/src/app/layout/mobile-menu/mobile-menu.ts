import { Component, model } from '@angular/core';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { SidebarMenu } from '../sidebar-menu/sidebar-menu';

@Component({
  imports: [NzDrawerModule, SidebarMenu],
  selector: 'app-mobile-menu',
  templateUrl: './mobile-menu.html',
})
export class MobileMenu {
  open = model(false);
}
