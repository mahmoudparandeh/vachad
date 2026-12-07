import { NgClass } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { filter, map } from 'rxjs';
import { isNavVisible, isRouteActive, sidebarMenuItems } from '../../core/model/nav-item';
import { SessionService } from '../../core/service/session.service';
import { ConfigStore } from '../../core/store/config.store';
import { IconComponent } from '../../ui/icon/icon.component';

@Component({
  imports: [NgClass, RouterLink, NzButtonModule, IconComponent],
  selector: 'app-sidebar-menu',
  templateUrl: './sidebar-menu.html',
})
export class SidebarMenu {
  today = signal(new Date());
  private readonly router = inject(Router);
  protected readonly sessionService = inject(SessionService);
  protected readonly configStore = inject(ConfigStore);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly navItems = computed(() => {
    const url = this.currentUrl();
    return sidebarMenuItems.filter((item) => isNavVisible(item, (permission) => this.sessionService.hasPermission(permission))).map((item) => ({ ...item, active: isRouteActive(url, item) }));
  });

  currentDateString = computed(() => {
    const date = this.configStore.currentDate();

    if (date?.jalali) {
      return `${date.jalali.year}/${date.jalali.month}/${date.jalali.day}`;
    }

    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      timeZone: 'Asia/Tehran',
    }).format(new Date());
  });
}
