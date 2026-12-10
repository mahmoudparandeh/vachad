import { computed, DestroyRef, inject, Service, signal } from '@angular/core';
import { accessExpiry, SessionStorage, tokenExpiry } from './session-storage';
import { AppError } from '../api/app-error';
import { schemas } from '../api/contract.gen';
import { validateSchema } from '../api/schema-tools';
import { Subject } from 'rxjs';
import type {
  AuthenticatedResponseDto,
  MeResponseDto,
  RoleSelectionResponseDto,
  TokenResponseDto,
  UserRoleSummaryDto,
} from '../api/generated';

@Service()
export class Session {
  private readonly storage = inject(SessionStorage);
  private readonly verified = signal(false);
  private expiresAt = 0;
  private refreshExpiresAt: number | null = null;
  private expirationTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly expiration = new Subject<void>();
  readonly expired$ = this.expiration.asObservable();
  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.expirationTimer);
      this.expiration.complete();
    });
  }
  private readonly credentials = signal<TokenResponseDto | null>(null);
  readonly account = signal<AuthenticatedResponseDto['user'] | null>(null);
  readonly activeRole = signal<UserRoleSummaryDto | null>(null);
  readonly permissions = signal<readonly string[]>([]);
  readonly roles = signal<readonly UserRoleSummaryDto[]>([]);
  readonly selection = signal<RoleSelectionResponseDto | null>(null);
  readonly selectionExpiresAt = signal(0);
  readonly revision = signal(0);
  readonly authenticated = computed(
    () => this.verified() && this.credentials() !== null && this.activeRole() !== null,
  );
  readonly displayName = computed(() =>
    [this.account()?.firstName, this.account()?.lastName].filter(Boolean).join(' '),
  );
  accessToken(): string | undefined {
    return this.credentials()?.accessToken;
  }
  refreshToken(): string | undefined {
    return this.credentials()?.refreshToken;
  }
  can(permission: string): boolean {
    return this.authenticated() && this.permissions().includes(permission);
  }
  choose(data: RoleSelectionResponseDto): void {
    this.clear();
    if (Object.keys(validateSchema(data, schemas['RoleSelectionResponseDto'] ?? {})).length ||
      !data.roles.length || data.expiresIn <= 0 || data.expiresIn > 300)
      throw new AppError('INVALID_SELECTION', 401, 'اطلاعات انتخاب نقش معتبر نیست. دوباره وارد شوید.');
    this.selection.set(data);
    this.selectionExpiresAt.set(Date.now() + data.expiresIn * 1000);
    this.storage.writeSelection(data, this.selectionExpiresAt());
  }
  establish(data: AuthenticatedResponseDto): void {
    this.clear();
    this.setTokens(data);
    this.account.set({
      id: data.user.id,
      personId: data.user.personId,
      firstName: data.user.firstName,
      lastName: data.user.lastName,
    });
    this.activeRole.set(data.activeRole);
    this.permissions.set(data.permissions);
    this.selection.set(null);
    this.roles.set([data.activeRole]);
    this.verified.set(true);
    this.revision.update((value) => value + 1);
    this.persist();
  }
  rotate(data: TokenResponseDto): void {
    this.setTokens(data);
    this.persist();
  }
  updateMe(data: MeResponseDto): void {
    if (
      Object.keys(validateSchema(data, schemas['MeResponseDto'] ?? {})).length ||
      data.id !== this.account()?.id ||
      !data.roles.some((role) => role.id === data.activeRole.id)
    ) {
      this.clear();
      throw new AppError('INVALID_SESSION', 401, 'نشست معتبر نیست. دوباره وارد شوید.');
    }
    this.account.set({
      id: data.id,
      personId: data.personId,
      firstName: data.firstName,
      lastName: data.lastName,
    });
    this.activeRole.set(data.activeRole);
    this.permissions.set(data.permissions);
    this.roles.set(data.roles);
    this.verified.set(true);
    this.persist();
  }
  updateRoles(roles: readonly UserRoleSummaryDto[]): void {
    this.roles.set(roles);
    this.persist();
  }
  restore(): boolean {
    const saved = this.storage.read();
    if (!saved) {
      const pending = this.storage.readSelection();
      if (pending) {
        this.selection.set(pending.data);
        this.selectionExpiresAt.set(pending.expiresAt);
      }
      return false;
    }
    this.storage.removeSelection();
    this.credentials.set(saved.tokens);
    this.account.set(saved.user);
    this.activeRole.set(saved.activeRole);
    this.roles.set(saved.roles);
    this.permissions.set(saved.permissions);
    this.verified.set(false);
    this.expiresAt = saved.expiresAt;
    this.refreshExpiresAt = saved.refreshExpiresAt;
    this.scheduleExpiry();
    return true;
  }
  accessExpired(): boolean {
    return this.expiresAt <= Date.now();
  }
  hasSelection(): boolean {
    if (this.selection() && Date.now() >= this.selectionExpiresAt()) this.clear();
    return this.selection() !== null;
  }
  private setTokens(data: TokenResponseDto): void {
    this.credentials.set({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      tokenType: data.tokenType,
      expiresIn: data.expiresIn,
    });
    this.expiresAt = accessExpiry(data);
    this.refreshExpiresAt = tokenExpiry(data.refreshToken);
    this.scheduleExpiry();
  }
  private scheduleExpiry(): void {
    clearTimeout(this.expirationTimer);
    const until = this.refreshExpiresAt ?? this.expiresAt;
    this.expirationTimer = setTimeout(
      () => {
        if (until > Date.now()) this.scheduleExpiry();
        else {
          this.clear();
          this.expiration.next();
        }
      },
      Math.min(Math.max(0, until - Date.now()), 2_147_483_647),
    );
  }
  private persist(): void {
    const tokens = this.credentials(),
      user = this.account(),
      activeRole = this.activeRole();
    if (!tokens || !user || !activeRole) return;
    this.storage.write({
      version: 1,
      tokens,
      user,
      activeRole,
      roles: [...this.roles()],
      permissions: [...this.permissions()],
      expiresAt: this.expiresAt,
      refreshExpiresAt: this.refreshExpiresAt,
    });
  }
  clear(): void {
    clearTimeout(this.expirationTimer);
    this.storage.remove();
    this.verified.set(false);
    this.expiresAt = 0;
    this.refreshExpiresAt = null;
    this.credentials.set(null);
    this.account.set(null);
    this.activeRole.set(null);
    this.permissions.set([]);
    this.roles.set([]);
    this.selection.set(null);
    this.selectionExpiresAt.set(0);
    this.revision.update((value) => value + 1);
  }
}
