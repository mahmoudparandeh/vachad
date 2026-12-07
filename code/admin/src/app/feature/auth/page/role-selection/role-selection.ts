import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { mapApiError } from '../../../../core/api/api-error';
import { SessionService } from '../../../../core/service/session.service';
import { AuthShell } from '../../component/auth-shell/auth-shell';

@Component({
  selector: 'app-role-selection',
  imports: [AuthShell, NzAlertModule, NzButtonModule, FormsModule, NzSelectModule],
  templateUrl: './role-selection.html',
})
export class RoleSelection {
  protected readonly session = inject(SessionService);
  private readonly router = inject(Router);
  protected readonly roleId = signal('');
  protected readonly error = signal('');
  protected async confirm(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.roleId() || this.session.busy()) return;
    this.error.set('');
    try {
      await this.session.selectRole(this.roleId());
      if (this.session.isLoggedIn()) await this.router.navigateByUrl('/');
    } catch (error) {
      this.error.set(mapApiError(error).message);
    }
  }
  protected back(): void {
    this.session.expire();
  }
}
