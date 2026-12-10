import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { form, FormField } from '@angular/forms/signals';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { Session } from '../../../../core/auth/session';
import { AuthStore } from '../../store/auth.store';

@Component({
  selector: 'vc-role-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FormField, NzRadioModule, NzButtonModule, NzIconModule],
  providers: [AuthStore],
  templateUrl: './role-page.html',
})
export class RolePage {
  readonly session = inject(Session);
  readonly store = inject(AuthStore);
  readonly selected = signal('');
  readonly roleControl = form(this.selected);
  readonly now = signal(Date.now());
  readonly remaining = computed(() => Math.max(0, Math.ceil((this.session.selectionExpiresAt() - this.now()) / 1000)));
  readonly expired = computed(() => this.remaining() === 0);
  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
