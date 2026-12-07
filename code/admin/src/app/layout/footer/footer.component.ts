import { Component, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { NavItem } from '../../core/model/nav-item';
import { IconComponent } from '../../ui/icon/icon.component';

@Component({
  selector: 'app-footer',
  imports: [IconComponent, RouterModule],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.less',
})
export class FooterComponent {
  protected readonly router = inject(Router);
  navItems: NavItem[] = [
    {
      label: 'footer.dashboard',
      icon: 'dashboard',
      iconSelected: 'dashboard-selected',
      route: '/',
      permission: 'companies.view',
    },
    {
      label: 'footer.project',
      icon: 'project',
      iconSelected: 'project-selected',
      route: '/projects',
      permission: 'companies.view',
    },
    {
      label: 'footer.message',
      icon: 'message',
      iconSelected: 'message-selected',
      route: '/chat-hub',
      permission: 'companies.view',
    },
    {
      label: 'footer.settings',
      icon: 'settings',
      iconSelected: 'settings-selected',
      route: '/settings',
      permission: 'companies.view',
    },
  ];
}
