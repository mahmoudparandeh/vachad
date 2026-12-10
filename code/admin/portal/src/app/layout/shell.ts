import {
  ChangeDetectionStrategy,
  afterRenderEffect,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { disabled, form, FormField } from '@angular/forms/signals';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { appError } from '../core/api/app-error';
import { AuthApi } from '../core/auth/auth-api';
import { Session } from '../core/auth/session';
import { Diagnostics } from '../core/diagnostics/diagnostics';
import { resources } from '../core/domain/catalog';

@Component({
  selector: 'vc-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    NzIconModule,
    NzSelectModule,
    FormField,
    CdkTrapFocus,
  ],
  templateUrl: './shell.html',
})
export class Shell {
  readonly session = inject(Session);
  private readonly auth = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly diagnostics = inject(Diagnostics);
  readonly mobileOpen = signal(false);
  private readonly breakpoints = inject(BreakpointObserver);
  readonly mobile = toSignal(this.breakpoints.observe('(max-width: 800px)').pipe(map((state) => state.matches)), {
    initialValue: this.breakpoints.isMatched('(max-width: 800px)'),
  });
  readonly navigationOpen = computed(() => this.mobile() && this.mobileOpen());
  private readonly menuTrigger = viewChild<ElementRef<HTMLButtonElement>>('menuTrigger');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly selectedRole = signal('');
  readonly roleControl = form(this.selectedRole, (path) => disabled(path, () => this.busy()));
  constructor() {
    let wasOpen = false;
    afterRenderEffect(() => {
      const open = this.navigationOpen();
      if (wasOpen && !open && this.mobile()) this.menuTrigger()?.nativeElement.focus();
      wasOpen = open;
    });
    effect(() => { if (!this.mobile()) this.mobileOpen.set(false); });
    effect(() => {
      this.selectedRole.set(this.session.activeRole()?.id ?? '');
    });
    effect(() => {
      const id = this.selectedRole();
      untracked(() => { if (id && id !== this.session.activeRole()?.id && !this.busy()) void this.switchRole(id); });
    });
  }
  readonly navigation = computed(() =>
    resources.filter((resource) => this.session.can(resource.permission)),
  );
  readonly initial = computed(() => this.session.account()?.firstName.slice(0, 1) ?? 'و');
  readonly today = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'long' }).format(
    new Date(),
  );
  closeMenu(): void { this.mobileOpen.set(false); }
  async switchRole(id: string): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.auth.switchRole(id);
      await this.router.navigateByUrl('/overview');
    } catch (error) {
      const mapped = appError(error);
      this.diagnostics.handleError(mapped);
      this.error.set(mapped.message);
    } finally {
      this.selectedRole.set(this.session.activeRole()?.id ?? '');
      this.busy.set(false);
    }
  }
  async logout(all = false): Promise<void> {
    if (all && !window.confirm('همهٔ نشست‌های این حساب باطل شوند؟')) return;
    try {
      await this.auth.logout(all);
    } catch (error) {
      this.diagnostics.handleError(error);
    } finally {
      await this.router.navigateByUrl('/auth/login');
    }
  }
}
