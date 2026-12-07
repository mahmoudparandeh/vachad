import { Location } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { NzBadgeModule } from 'ng-zorro-antd/badge';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { SessionService } from '../../core/service/session.service';
import { ConfigStore } from '../../core/store/config.store';
import { IconComponent } from '../../ui/icon/icon.component';
import { MobileMenu } from '../mobile-menu/mobile-menu';
import { mapApiError } from '../../core/api/api-error';

@Component({
  selector: 'app-header-common',
  imports: [
    NzButtonModule,
    IconComponent,
    NzDropdownModule,
    NzBadgeModule,
    MobileMenu,
  ],
  templateUrl: './header-common.component.html',
  styleUrl: './header-common.component.less',
})
export class HeaderCommonComponent {
  profileOpened = signal(false);
  menuOpen = signal(false);
  readonly roleError = signal('');
  readonly rolesLoading = signal(false);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly sessionService = inject(SessionService);
  protected readonly router = inject(Router);
  protected readonly location = inject(Location);
  protected readonly configStore = inject(ConfigStore);

  logout(): void {
    this.sessionService.logout();
  }

  profileVisibility(open: boolean): void {
    this.profileOpened.set(open);
    if (!open || this.rolesLoading()) return;
    this.rolesLoading.set(true);
    this.roleError.set('');
    this.sessionService.loadAvailableRoles().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.rolesLoading.set(false),
      error: (error: unknown) => { this.rolesLoading.set(false); this.roleError.set(mapApiError(error).message); },
    });
  }

  async switchRole(roleId: string): Promise<void> {
    this.roleError.set('');
    try { await this.sessionService.switchRole(roleId); this.profileOpened.set(false); }
    catch (error) { this.roleError.set(mapApiError(error).message); }
  }

  goBack(): void {
    this.location.back();
  }
}
