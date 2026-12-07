import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NzMessageService } from 'ng-zorro-antd/message';
import { catchError, defer, finalize, firstValueFrom, from, map, Observable, of, shareReplay, Subject, switchMap, take, tap, throwError } from 'rxjs';
import { ApiError, mapApiError } from '../api/api-error';
import type { AuthenticatedResponseDto, MeResponseDto, RoleSelectionResponseDto, TokenResponseDto, UserRoleSummaryDto } from '../api/generated-contracts';
import { AuthService } from '../auth/auth.service';
import { requiresRoleSelection } from '../auth/model/auth';
import { AccessRequirement } from '../model/permission';

export type SessionPhase = 'anonymous' | 'selecting-role' | 'authorizing' | 'authenticated' | 'switching-role';

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly message = inject(NzMessageService);
  private readonly credentials = signal<TokenResponseDto | null>(null);
  private readonly currentUser = signal<MeResponseDto | null>(null);
  private readonly pendingSelection = signal<RoleSelectionResponseDto | null>(null);
  private readonly currentPhase = signal<SessionPhase>('anonymous');
  private refreshRequest?: Observable<string | null>;
  private selectionTimer?: ReturnType<typeof setTimeout>;
  private selectionDeadline = 0;
  private generation = 0;
  private readonly cancelled = new Subject<void>();
  private readonly changed = new Subject<void>();

  readonly requestsCancelled$ = this.cancelled.asObservable();
  readonly contextChanged$ = this.changed.asObservable();
  readonly phase = this.currentPhase.asReadonly();
  readonly selection = this.pendingSelection.asReadonly();
  readonly userSignal = this.currentUser.asReadonly();
  readonly tokenSignal = computed(() => this.credentials()?.accessToken ?? null);
  readonly activeRole = computed(() => this.currentUser()?.activeRole ?? null);
  readonly rolesSignal = computed(() => this.activeRole() ? [this.activeRole()!.slug] : []);
  readonly permissionsSignal = computed(() => this.currentUser()?.permissions ?? []);
  readonly availableRoles = computed(() => this.selection()?.roles ?? this.currentUser()?.roles ?? []);
  readonly loggedInSignal = computed(() => (this.phase() === 'authenticated' || this.phase() === 'switching-role') && !!this.credentials() && !!this.currentUser());
  readonly busy = computed(() => this.phase() === 'authorizing' || this.phase() === 'switching-role');

  constructor() {
    // Retire the former app's persisted bearer/permission snapshot; never trust it.
    for (const key of ['token', 'user', 'permissions', 'expire', 'roles']) localStorage.removeItem(key);
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.selectionTimer);
      this.cancelled.complete();
      this.changed.complete();
    });
  }

  setData(selection: RoleSelectionResponseDto): void {
    this.reset();
    this.pendingSelection.set(selection);
    this.currentPhase.set('selecting-role');
    this.selectionDeadline = Date.now() + selection.expiresIn * 1000;
    this.selectionTimer = setTimeout(() => {
      this.reset();
      void this.router.navigateByUrl('/auth/login');
      this.message.warning('مهلت انتخاب نقش به پایان رسید. دوباره وارد شوید.');
    }, selection.expiresIn * 1000);
  }

  async selectRole(roleId: string): Promise<void> {
    const selection = this.selection();
    if (this.busy()) return;
    if (!selection || Date.now() >= this.selectionDeadline || !selection.roles.some((role) => role.id === roleId)) {
      throw new ApiError('نقش معتبر را انتخاب کنید یا دوباره وارد شوید.', 400, 'INVALID_ROLE_SELECTION');
    }
    const generation = this.generation;
    this.currentPhase.set('authorizing');
    let issued = false;
    try {
      const tokens = await firstValueFrom(this.auth.selectRole(selection.selectionToken, roleId));
      if (generation !== this.generation) return;
      issued = true;
      await this.establish(tokens, generation, roleId, tokens);
    } catch (error) {
      if (generation === this.generation) {
        if (issued) this.reset();
        else this.currentPhase.set('selecting-role');
      }
      throw mapApiError(error);
    }
  }

  async switchRole(roleId: string): Promise<void> {
    if (!this.isLoggedIn() || this.busy() || roleId === this.activeRole()?.id) return;
    if (!this.availableRoles().some((role) => role.id === roleId)) {
      throw new ApiError('این نقش در دسترس حساب شما نیست.', 403, 'ROLE_NOT_ASSIGNED');
    }
    const generation = this.generation;
    this.currentPhase.set('switching-role');
    this.cancelled.next();
    let issued = false;
    try {
      const tokens = await firstValueFrom(this.auth.switchRole(roleId));
      if (generation !== this.generation) return;
      issued = true;
      this.currentUser.set(null);
      this.changed.next();
      await this.establish(tokens, generation, roleId, tokens);
      await this.router.navigateByUrl('/');
    } catch (error) {
      const safe = mapApiError(error);
      if (generation === this.generation) {
        if (issued || safe.status === 401 || safe.code === 'NO_USABLE_ROLES') this.expire();
        else this.currentPhase.set('authenticated');
      }
      throw safe;
    }
  }

  loadAvailableRoles(): Observable<UserRoleSummaryDto[]> {
    return this.auth.availableRoles().pipe(tap((roles) => {
      this.currentUser.update((user) => user ? { ...user, roles } : null);
    }));
  }

  /** Revoke the old permission snapshot before re-reading a changed active role/account. */
  async refreshAuthority(): Promise<void> {
    const previous = this.currentUser();
    if (!previous || !this.credentials()) return;
    const generation = this.generation;
    this.currentUser.set({ ...previous, permissions: [] });
    this.cancelled.next();
    this.changed.next();
    try {
      const user = await firstValueFrom(this.auth.me());
      if (generation !== this.generation) return;
      if (user.accountType !== 'ADMIN' || user.activeRole.id !== previous.activeRole.id) throw new ApiError('نقش فعال تغییر کرده است؛ دوباره وارد شوید.', 401, 'ROLE_CONTEXT_CHANGED');
      this.currentUser.set(user);
      await this.router.navigateByUrl('/');
    } catch {
      if (generation === this.generation) this.expire();
      this.message.warning('دسترسی‌های نشست تغییر کرده است؛ وضعیت ورود دوباره بررسی شد.');
    }
  }

  refreshAccess(): Observable<string | null> {
    if (this.refreshRequest) return this.refreshRequest;
    const credentials = this.credentials();
    if (!credentials) return throwError(() => new ApiError('دوباره وارد شوید.', 401, 'SESSION_EXPIRED'));
    const generation = this.generation;
    const expectedRoleId = this.activeRole()?.id;
    const pending: Observable<string | null> = defer(() => this.auth.refresh(credentials.refreshToken)).pipe(
      switchMap((response) => {
        if (generation !== this.generation) return of(null);
        if (requiresRoleSelection(response)) {
          this.setData(response);
          void this.router.navigateByUrl('/auth/select-role');
          return of(null);
        }
        return from(this.establish(response, generation, expectedRoleId)).pipe(map(() => this.getToken()));
      }),
      catchError((error: unknown) => {
        if (generation === this.generation) this.expire();
        return throwError(() => mapApiError(error));
      }),
      finalize(() => { if (this.refreshRequest === pending) this.refreshRequest = undefined; }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.refreshRequest = pending;
    return pending;
  }

  private async establish(tokens: TokenResponseDto, generation: number, expectedRoleId?: string, selected?: AuthenticatedResponseDto): Promise<void> {
    if (generation !== this.generation) return;
    this.credentials.set(tokens);
    const user = await firstValueFrom(this.auth.me());
    if (generation !== this.generation) return;
    if (user.accountType !== 'ADMIN' || (expectedRoleId && user.activeRole.id !== expectedRoleId)
      || (selected && (selected.activeRole.id !== user.activeRole.id || selected.user.id !== user.id))) {
      throw new ApiError('نشست معتبر پنل مدیریت دریافت نشد.', 401, 'INVALID_ACCOUNT_CONTEXT');
    }
    clearTimeout(this.selectionTimer);
    this.pendingSelection.set(null);
    this.currentUser.set(selected ? { ...user, permissions: [...selected.permissions] } : user);
    this.currentPhase.set('authenticated');
  }

  logout(): void {
    // Queue revocation while credentials are available; always clear local context.
    this.auth.logout().pipe(take(1)).subscribe({
      error: () => this.message.warning('از این دستگاه خارج شدید؛ تأیید خروج سرور دریافت نشد.'),
    });
    this.expire();
  }

  expire(): void { this.reset(); void this.router.navigateByUrl('/auth/login'); }
  reset(): void {
    this.generation++;
    this.refreshRequest = undefined;
    clearTimeout(this.selectionTimer);
    this.credentials.set(null);
    this.currentUser.set(null);
    this.pendingSelection.set(null);
    this.currentPhase.set('anonymous');
    this.cancelled.next();
    this.changed.next();
  }

  isLoggedIn(): boolean { return this.loggedInSignal(); }
  getToken(): string | null { return this.tokenSignal(); }
  getUser(): MeResponseDto | null { return this.currentUser(); }
  get token() { return this.tokenSignal; }
  get user() { return this.userSignal; }
  hasRole(role: string): boolean { return this.phase() === 'authenticated' && this.activeRole()?.slug === role; }
  hasPermission(permission: string): boolean { return this.phase() === 'authenticated' && this.permissionsSignal().includes(permission); }
  check({ permissions = [], roles = [], match = 'any' }: AccessRequirement): boolean {
    if (!this.isLoggedIn()) return false;
    const results = [...roles.map((role) => this.hasRole(role)), ...permissions.map((permission) => this.hasPermission(permission))];
    return !results.length || (match === 'all' ? results.every(Boolean) : results.some(Boolean));
  }
}
