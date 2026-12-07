import { computed, DestroyRef, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NzMessageService } from 'ng-zorro-antd/message';
import { catchError, defer, finalize, firstValueFrom, from, Observable, shareReplay, Subject, take, tap, throwError } from 'rxjs';
import { ApiError, mapApiError } from '../api/api-error';
import type { AuthenticatedResponseDto, MeResponseDto, RoleSelectionResponseDto, TokenResponseDto, UserRoleSummaryDto } from '../api/generated-contracts';
import { AuthService } from '../auth/auth.service';
import { requiresRoleSelection } from '../auth/model/auth';
import { AccessRequirement } from '../model/permission';
import { createStoredSession, parseStoredSession, SESSION_STORAGE_KEY, StoredSession } from './session-storage';

export type SessionPhase = 'anonymous' | 'selecting-role' | 'authorizing' | 'authenticated' | 'switching-role';

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly message = inject(NzMessageService);
  private readonly browser = inject(PLATFORM_ID) === 'browser' && typeof window !== 'undefined' ? window : null;
  private readonly storage = this.browserStorage();
  private readonly credentials = signal<TokenResponseDto | null>(null);
  private readonly currentUser = signal<MeResponseDto | null>(null);
  private readonly pendingSelection = signal<RoleSelectionResponseDto | null>(null);
  private readonly currentPhase = signal<SessionPhase>('anonymous');
  private refreshRequest?: Observable<string | null>;
  private initialization?: Promise<void>;
  private stored?: StoredSession;
  private needsValidation = false;
  private lastStorageValue: string | null = null;
  private accessTimer?: ReturnType<typeof setTimeout>;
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
  readonly permissionsSignal = computed(() => this.phase() === 'authenticated' ? this.currentUser()?.permissions ?? [] : []);
  readonly availableRoles = computed(() => this.selection()?.roles ?? this.currentUser()?.roles ?? []);
  readonly loggedInSignal = computed(() => (this.phase() === 'authenticated' || this.phase() === 'switching-role') && !!this.credentials() && !!this.currentUser());
  readonly busy = computed(() => this.phase() === 'authorizing' || this.phase() === 'switching-role');

  constructor() {
    // Legacy split keys cannot establish a session or recover a restricted selection proof.
    for (const key of ['token', 'user', 'permissions', 'expire', 'roles']) {
      try { this.storage?.removeItem(key); } catch { /* Storage can be disabled by browser policy. */ }
    }
    this.restore(this.readStorage());
    this.browser?.addEventListener('storage', this.onStorage);
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.selectionTimer);
      clearTimeout(this.accessTimer);
      this.generation++;
      this.browser?.removeEventListener('storage', this.onStorage);
      this.cancelled.complete();
      this.changed.complete();
    });
  }

  /** Bootstrap and guards await one validation; restored grants stay locked until /me succeeds. */
  initialize(): Promise<void> {
    if (this.initialization) return this.initialization;
    if (!this.requiresValidation()) return Promise.resolve();
    this.needsValidation = true;
    this.currentPhase.set('authorizing');
    const validation = this.refreshRequest
      ? firstValueFrom(this.refreshRequest).then(() => undefined, () => undefined)
      : this.validateRestored();
    const pending = validation.finally(() => {
      if (this.initialization === pending) this.initialization = undefined;
    });
    this.initialization = pending;
    return pending;
  }

  requiresValidation(): boolean {
    return this.needsValidation || (!!this.credentials() && !!this.stored && this.stored.accessExpiresAt <= Date.now());
  }

  private async validateRestored(): Promise<void> {
    const generation = this.generation;
    const stored = this.stored;
    if (!stored) { this.reset(); return; }
    try {
      if (stored.accessExpiresAt <= Date.now()) {
        await firstValueFrom(this.refreshAccess());
        return;
      }
      try {
        const user = await firstValueFrom(this.auth.me());
        if (generation !== this.generation) return;
        this.assertIdentity(user, stored.user.activeRole.id, stored.user);
        this.commit(stored.credentials, user);
      } catch (error) {
        if (generation !== this.generation) return;
        const safe = mapApiError(error);
        if (safe.status !== 401 || ['ROLE_SELECTION_REQUIRED', 'NO_USABLE_ROLES', 'INVALID_ACCOUNT_CONTEXT'].includes(safe.code)) throw safe;
        await firstValueFrom(this.refreshAccess());
      }
    } catch {
      if (generation === this.generation) this.reset();
    }
  }

  private browserStorage(): Storage | null {
    try { return this.browser?.localStorage ?? null; } catch { return null; }
  }

  private readStorage(): string | null {
    try { return this.storage?.getItem(SESSION_STORAGE_KEY) ?? null; } catch { return null; }
  }

  private restore(raw: string | null): void {
    this.lastStorageValue = raw;
    const stored = parseStoredSession(raw);
    if (!stored) { if (raw !== null) this.removePersisted(); return; }
    this.stored = stored;
    this.credentials.set(stored.credentials);
    this.currentUser.set(stored.user);
    this.needsValidation = true;
    this.currentPhase.set('authorizing');
  }

  private readonly onStorage = (event: StorageEvent): void => {
    if ((event.key !== SESSION_STORAGE_KEY && event.key !== null) || (event.storageArea && event.storageArea !== this.storage)) return;
    // Read the latest value rather than accepting an event queued before a newer role/logout.
    const raw = this.readStorage();
    if (raw === this.lastStorageValue) return;
    this.adoptStoredChange(raw);
  };

  private sameContext(left: MeResponseDto, right: MeResponseDto | null | undefined): boolean {
    return !!right && left.id === right.id && left.personId === right.personId && left.sessionId === right.sessionId && left.activeRole.id === right.activeRole.id;
  }

  private adoptStoredChange(raw: string | null): void {
    const previous = this.currentUser();
    const candidate = parseStoredSession(raw);
    const sameContext = !!candidate && this.sameContext(candidate.user, previous);
    this.clearContext(!sameContext);
    this.restore(raw);
    if (this.needsValidation) void this.initialize().then(() => {
      const current = this.currentUser();
      if (sameContext && this.isLoggedIn() && previous && current && previous.activeRole.slug === current.activeRole.slug
        && previous.permissions.length === current.permissions.length && previous.permissions.every((permission) => current.permissions.includes(permission))) return;
      if (sameContext && this.isLoggedIn()) { this.cancelled.next(); this.changed.next(); }
      return this.router.navigateByUrl(this.isLoggedIn() ? '/' : this.selection() ? '/auth/select-role' : '/auth/login');
    });
    else void this.router.navigateByUrl('/auth/login');
  }

  private removePersisted(): void {
    this.lastStorageValue = null;
    try { this.storage?.removeItem(SESSION_STORAGE_KEY); } catch { /* Keep logout usable when storage is unavailable. */ }
  }

  private persist(): void {
    if (!this.stored) return;
    const raw = JSON.stringify(this.stored);
    if (raw === this.lastStorageValue) return;
    try {
      this.storage?.setItem(SESSION_STORAGE_KEY, raw);
      this.lastStorageValue = raw;
    } catch {
      // Do not leave the previous role/token pair behind after a failed replacement.
      this.removePersisted();
    }
  }

  private assertIdentity(user: MeResponseDto, expectedRoleId?: string, previous?: MeResponseDto): void {
    if (user.accountType !== 'ADMIN' || (expectedRoleId && user.activeRole.id !== expectedRoleId)
      || (previous && (user.id !== previous.id || user.personId !== previous.personId || user.sessionId !== previous.sessionId))) {
      throw new ApiError('نشست معتبر پنل مدیریت دریافت نشد.', 401, 'INVALID_ACCOUNT_CONTEXT');
    }
  }

  private commit(tokens: TokenResponseDto, user: MeResponseDto): void {
    const stored = createStoredSession(tokens, user);
    if (!stored || stored.accessExpiresAt <= Date.now()) throw new ApiError('نشست معتبر پنل مدیریت دریافت نشد.', 401, 'INVALID_ACCOUNT_CONTEXT');
    this.stored = stored;
    this.credentials.set(tokens);
    this.currentUser.set(user);
    this.needsValidation = false;
    this.currentPhase.set('authenticated');
    this.persist();
    clearTimeout(this.accessTimer);
    this.accessTimer = setTimeout(() => { void this.initialize(); }, Math.min(Math.max(stored.accessExpiresAt - Date.now(), 0), 2147483647));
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
      const safe = mapApiError(error);
      if (generation === this.generation) {
        if (issued || safe.status === 401 || safe.code === 'NO_USABLE_ROLES') this.reset();
        else this.currentPhase.set('selecting-role');
      }
      throw safe;
    }
  }

  async switchRole(roleId: string): Promise<void> {
    if (!this.isLoggedIn() || this.busy() || roleId === this.activeRole()?.id) return;
    if (!this.availableRoles().some((role) => role.id === roleId)) {
      throw new ApiError('این نقش در دسترس حساب شما نیست.', 403, 'ROLE_NOT_ASSIGNED');
    }
    const generation = ++this.generation;
    this.refreshRequest = undefined;
    this.initialization = undefined;
    clearTimeout(this.accessTimer);
    this.currentPhase.set('switching-role');
    this.cancelled.next();
    let issued = false;
    try {
      const tokens = await firstValueFrom(this.auth.switchRole(roleId));
      if (generation !== this.generation) return;
      issued = true;
      this.removePersisted();
      this.currentUser.set(null);
      this.changed.next();
      await this.establish(tokens, generation, roleId, tokens);
      await this.router.navigateByUrl('/');
    } catch (error) {
      const safe = mapApiError(error);
      if (generation === this.generation) {
        if (issued || safe.status === 401 || safe.code === 'NO_USABLE_ROLES') this.expire();
        else this.commit(this.credentials()!, this.currentUser()!);
      }
      throw safe;
    }
  }

  loadAvailableRoles(): Observable<UserRoleSummaryDto[]> {
    const generation = this.generation;
    return this.auth.availableRoles().pipe(tap((roles) => {
      const user = this.currentUser();
      if (generation !== this.generation || this.phase() !== 'authenticated' || !user || !this.credentials()) return;
      const activeRole = roles.find((role) => role.id === user.activeRole.id);
      if (!activeRole) { this.expire(); return; }
      this.commit(this.credentials()!, { ...user, activeRole, roles });
    }));
  }

  /** Revoke the old permission snapshot before re-reading a changed active role/account. */
  async refreshAuthority(): Promise<void> {
    if (this.requiresValidation()) await this.initialize();
    const previous = this.currentUser();
    if (!previous || !this.credentials()) return;
    const generation = ++this.generation;
    this.initialization = undefined;
    this.refreshRequest = undefined;
    this.needsValidation = true;
    this.currentPhase.set('authorizing');
    this.currentUser.set({ ...previous, permissions: [] });
    this.stored = createStoredSession(this.credentials()!, this.currentUser()!) ?? undefined;
    this.persist();
    this.cancelled.next();
    this.changed.next();
    try {
      const user = await firstValueFrom(this.auth.me());
      if (generation !== this.generation) return;
      this.assertIdentity(user, previous.activeRole.id, previous);
      this.commit(this.credentials()!, user);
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
    const previous = this.currentUser();
    const pending: Observable<string | null> = defer(() => {
      if (generation !== this.generation || !this.stored) {
        return throwError(() => new ApiError('دوباره وارد شوید.', 401, 'SESSION_EXPIRED'));
      }
      this.needsValidation = true;
      this.currentPhase.set('authorizing');
      return from(this.refreshWithLock(credentials, generation, previous));
    }).pipe(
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

  private async refreshWithLock(credentials: TokenResponseDto, generation: number, previous: MeResponseDto | null): Promise<string | null> {
    let locks: LockManager | undefined;
    try { locks = this.storage ? this.browser?.navigator.locks : undefined; } catch { /* Browser policy may deny locks as well as storage. */ }
    if (!locks) return this.refreshUnderLock(credentials, generation, previous);
    let entered = false;
    try {
      return await locks.request(`${SESSION_STORAGE_KEY}.refresh`, { mode: 'exclusive' }, () => {
        entered = true;
        // Hold the lock through /me and persistence, not just the refresh HTTP response.
        return this.refreshUnderLock(credentials, generation, previous);
      });
    } catch (error) {
      if (entered) throw error;
      return this.refreshUnderLock(credentials, generation, previous);
    }
  }

  private async refreshUnderLock(credentials: TokenResponseDto, generation: number, previous: MeResponseDto | null): Promise<string | null> {
    if (generation !== this.generation) return null;
    if (this.storage && this.lastStorageValue !== null) {
      const raw = this.readStorage();
      if (raw !== this.lastStorageValue) {
        const peer = parseStoredSession(raw);
        if (!peer || !this.sameContext(peer.user, previous)) {
          this.adoptStoredChange(raw);
          return null;
        }
        this.stored = peer;
        this.lastStorageValue = raw;
        this.credentials.set(peer.credentials);
        this.currentUser.set(peer.user);
        credentials = peer.credentials;
        if (peer.accessExpiresAt > Date.now()) {
          const user = await firstValueFrom(this.auth.me());
          if (generation !== this.generation) return null;
          this.assertIdentity(user, peer.user.activeRole.id, peer.user);
          this.commit(credentials, user);
          return this.getToken();
        }
      }
    }
    if (!this.stored || this.stored.refreshExpiresAt <= Date.now()) throw new ApiError('دوباره وارد شوید.', 401, 'SESSION_EXPIRED');
    const response = await firstValueFrom(this.auth.refresh(credentials.refreshToken));
    if (generation !== this.generation) return null;
    if (requiresRoleSelection(response)) {
      this.setData(response);
      void this.router.navigateByUrl('/auth/select-role');
      return null;
    }
    await this.establish(response, generation, previous?.activeRole.id, undefined, previous ?? undefined);
    return generation === this.generation ? this.getToken() : null;
  }

  private async establish(response: TokenResponseDto, generation: number, expectedRoleId?: string, selected?: AuthenticatedResponseDto, previous?: MeResponseDto): Promise<void> {
    if (generation !== this.generation) return;
    const tokens: TokenResponseDto = { accessToken: response.accessToken, refreshToken: response.refreshToken, tokenType: response.tokenType, expiresIn: response.expiresIn };
    this.credentials.set(tokens);
    const user = await firstValueFrom(this.auth.me());
    if (generation !== this.generation) return;
    this.assertIdentity(user, expectedRoleId, previous);
    if (selected && (selected.activeRole.id !== user.activeRole.id || selected.user.id !== user.id || selected.user.personId !== user.personId)) {
      throw new ApiError('نشست معتبر پنل مدیریت دریافت نشد.', 401, 'INVALID_ACCOUNT_CONTEXT');
    }
    clearTimeout(this.selectionTimer);
    this.pendingSelection.set(null);
    this.commit(tokens, selected ? { ...user, permissions: [...selected.permissions] } : user);
  }

  logout(): void {
    // Queue revocation while credentials are available; always clear local context.
    this.auth.logout().pipe(take(1)).subscribe({
      error: () => this.message.warning('از این دستگاه خارج شدید؛ تأیید خروج سرور دریافت نشد.'),
    });
    this.expire();
  }

  logoutAll(): void {
    this.auth.logoutAll().pipe(take(1)).subscribe({
      error: () => this.message.warning('از این دستگاه خارج شدید؛ تأیید خروج همهٔ نشست‌ها دریافت نشد.'),
    });
    this.expire();
  }

  expire(): void { this.reset(); void this.router.navigateByUrl('/auth/login'); }
  reset(): void {
    this.clearContext();
    this.removePersisted();
  }

  private clearContext(notify = true): void {
    this.generation++;
    this.refreshRequest = undefined;
    this.initialization = undefined;
    clearTimeout(this.selectionTimer);
    clearTimeout(this.accessTimer);
    this.stored = undefined;
    this.needsValidation = false;
    this.credentials.set(null);
    this.currentUser.set(null);
    this.pendingSelection.set(null);
    this.currentPhase.set('anonymous');
    if (notify) { this.cancelled.next(); this.changed.next(); }
  }

  isLoggedIn(): boolean { return this.loggedInSignal() && !this.requiresValidation(); }
  getToken(): string | null { return this.tokenSignal(); }
  getUser(): MeResponseDto | null { return this.currentUser(); }
  get token() { return this.tokenSignal; }
  get user() { return this.userSignal; }
  hasRole(role: string): boolean { return this.phase() === 'authenticated' && !this.requiresValidation() && this.activeRole()?.slug === role; }
  hasPermission(permission: string): boolean { return this.phase() === 'authenticated' && !this.requiresValidation() && this.permissionsSignal().includes(permission); }
  check({ permissions = [], roles = [], match = 'any' }: AccessRequirement): boolean {
    if (!this.isLoggedIn()) return false;
    const results = [...roles.map((role) => this.hasRole(role)), ...permissions.map((permission) => this.hasPermission(permission))];
    return !results.length || (match === 'all' ? results.every(Boolean) : results.some(Boolean));
  }
}
