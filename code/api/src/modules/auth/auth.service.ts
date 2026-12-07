import { Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { normalizeNationalCode } from '@common/utils/national-code';
import { OtpPurpose, AuthChallengePurpose } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';
import { OtpService } from '@modules/otp/otp.service';
import { revokeAccountAccess, unauthorized } from './auth-transaction';
import { ChallengeService, roleSelectionHash } from './challenge.service';
import { TokenService } from './token.service';
import { PasswordService } from './password.service';
import { FilesService } from '@modules/files/files.service';
import {
  PermissionResolver,
  resolveRolePermissions,
} from '@modules/rbac/permission-resolver.service';
import type { AccountPrincipal } from '@common/interfaces/authenticated-user.interface';
import { assignedRoles, lockAssignedRole } from './role-context';
import { maskNationalCode, maskPhone } from '@common/utils/mask';
import {
  loadAccount,
  lockAccount,
  ownerWhere,
  requireAccount,
  type AccountType,
} from './account-context';

const DUMMY_HASH = '$2b$12$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly otp: OtpService,
    private readonly challenges: ChallengeService,
    private readonly tokens: TokenService,
    private readonly passwords: PasswordService,
    private readonly files: FilesService,
    private readonly permissions: PermissionResolver,
  ) {}

  refresh(token: string, type: AccountType = 'ADMIN') {
    return this.tokens.refresh(token, type);
  }
  async logout(user: AccountPrincipal, all = false) {
    await this.prisma.base.$transaction(async (tx) => {
      await lockAccount(tx, user.accountType, user.id);
      if (all) return revokeAccountAccess(tx, user.accountType, user.id);
      const owner = ownerWhere(user.accountType, user.id);
      await tx.session.updateMany({
        where: { ...owner, id: user.sessionId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await tx.refreshToken.updateMany({
        where: { ...owner, sessionId: user.sessionId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });
  }
  async me(identity: AccountPrincipal) {
    const account = await requireAccount(this.prisma.base, identity.accountType, identity.id);
    const person = account.person;
    const common = {
      id: account.id,
      accountType: account.accountType,
      personId: person.id,
      firstName: person.firstName,
      lastName: person.lastName,
      nationalCode: maskNationalCode(person.nationalCode),
      phone: person.phone ? maskPhone(person.phone) : null,
      status: 'ACTIVE',
      hasPassword: account.password !== null,
    };
    if (identity.accountType === 'WEBSITE') return common;
    const user = await this.prisma.client.user.findUnique({
      where: { id: identity.id },
      include: { avatarFile: true },
    });
    if (!user) throw unauthorized();
    return {
      ...common,
      activeRole: (await assignedRoles(this.prisma.base, user.id)).find(
        (role) => role.id === identity.roleId,
      ),
      roles: await assignedRoles(this.prisma.base, user.id),
      sessionId: identity.sessionId,
      permissions: [...(await this.permissions.getPermissionSlugs(identity.roleId))],
      avatar:
        user.avatarFile && !user.avatarFile.deletedAt
          ? {
              id: user.avatarFile.id,
              url: this.files.toResponse(user.avatarFile).url,
              mimeType: user.avatarFile.mimeType,
              size: this.files.toResponse(user.avatarFile).size,
            }
          : null,
    };
  }
  private async findAccount(nationalCode: string, type: AccountType) {
    const person = await this.prisma.client.person.findUnique({
      where: { nationalCode: normalizeNationalCode(nationalCode) },
      select: { id: true },
    });
    if (!person) return null;
    const row =
      type === 'ADMIN'
        ? await this.prisma.client.user.findUnique({
            where: { personId: person.id },
            select: { id: true },
          })
        : await this.prisma.client.websiteUser.findUnique({
            where: { personId: person.id },
            select: { id: true },
          });
    return row ? loadAccount(this.prisma.base, type, row.id) : null;
  }
  private purpose(purpose: OtpPurpose, hasPassword: boolean): OtpPurpose {
    // Generic identify can always lead to this OTP route; proof determines the next step.
    return purpose === OtpPurpose.LOGIN && !hasPassword ? OtpPurpose.FIRST_PASSWORD_SETUP : purpose;
  }
  async verifyOtp(
    nationalCode: string,
    code: string,
    purpose: OtpPurpose,
    type: AccountType = 'ADMIN',
  ) {
    const current = await this.findAccount(nationalCode, type);
    if (!current) throw unauthorized();
    const result = await this.prisma.base.$transaction(async (tx) => {
      await lockAccount(tx, type, current.id);
      const account = await requireAccount(
        tx,
        type,
        current.id,
        normalizeNationalCode(nationalCode),
      );
      const effective = this.purpose(purpose, account.password !== null);
      if ((effective === OtpPurpose.FIRST_PASSWORD_SETUP) !== (account.password === null))
        throw unauthorized();
      if (!(await this.otp.verify(tx, account, effective, code))) return null;
      if (effective === OtpPurpose.LOGIN)
        return type === 'ADMIN'
          ? this.challenges.roleSelection(tx, account)
          : this.tokens.toResponse(await this.tokens.issue(tx, account));
      return this.challenges.issue(tx, account, effective);
    });
    if (!result) throw unauthorized();
    return result;
  }
  async setPassword(
    nationalCode: string,
    challenge: string,
    password: string,
    purpose: AuthChallengePurpose,
    type: AccountType = 'ADMIN',
  ) {
    const current = await this.findAccount(nationalCode, type);
    if (!current) throw unauthorized();
    const hashed = await this.passwords.hash(password);
    return this.prisma.base.$transaction(async (tx) => {
      await lockAccount(tx, type, current.id);
      const account = await requireAccount(
        tx,
        type,
        current.id,
        normalizeNationalCode(nationalCode),
      );
      if ((purpose === AuthChallengePurpose.FIRST_PASSWORD_SETUP) !== (account.password === null))
        throw unauthorized();
      await this.challenges.consume(tx, account, purpose, challenge);
      if (type === 'ADMIN')
        await tx.user.update({ where: { id: account.id }, data: { password: hashed } });
      else await tx.websiteUser.update({ where: { id: account.id }, data: { password: hashed } });
      if (purpose === AuthChallengePurpose.FORGOT_PASSWORD) {
        await revokeAccountAccess(tx, type, account.id);
        return undefined;
      }
      return type === 'ADMIN'
        ? this.challenges.roleSelection(tx, account)
        : this.tokens.toResponse(await this.tokens.issue(tx, account));
    });
  }
  async loginPassword(nationalCode: string, password: string, type: AccountType = 'ADMIN') {
    const current = await this.findAccount(nationalCode, type);
    const valid = await this.passwords.verify(password, current?.password ?? DUMMY_HASH);
    if (!current?.password || !valid) throw unauthorized();
    return this.prisma.base.$transaction(async (tx) => {
      await lockAccount(tx, type, current.id);
      const account = await requireAccount(
        tx,
        type,
        current.id,
        normalizeNationalCode(nationalCode),
      );
      if (account.password !== current.password) throw unauthorized();
      return type === 'ADMIN'
        ? this.challenges.roleSelection(tx, account)
        : this.tokens.toResponse(await this.tokens.issue(tx, account));
    });
  }
  async requestOtp(nationalCode: string, purpose: OtpPurpose, type: AccountType = 'ADMIN') {
    const current = await this.findAccount(nationalCode, type);
    if (!current) return this.otp.response();
    try {
      return await this.prisma.base.$transaction(
        async (tx) => {
          await lockAccount(tx, type, current.id);
          const account = await requireAccount(
            tx,
            type,
            current.id,
            normalizeNationalCode(nationalCode),
          );
          const effective = this.purpose(purpose, account.password !== null);
          if ((effective === OtpPurpose.FIRST_PASSWORD_SETUP) !== (account.password === null))
            return this.otp.response();
          return this.otp.request(tx, account, effective);
        },
        { timeout: 15000 },
      );
    } catch (error) {
      if (error instanceof UnauthorizedException || error instanceof ServiceUnavailableException)
        return this.otp.response();
      throw error;
    }
  }
  identify(_nationalCode: string, _type: AccountType = 'ADMIN') {
    return { flow: 'CONTINUE', methods: ['PASSWORD', 'OTP'] };
  }
  availableRoles(identity: AccountPrincipal) {
    if (identity.accountType !== 'ADMIN') throw unauthorized();
    return assignedRoles(this.prisma.base, identity.id);
  }
  async selectRole(selectionToken: string, roleId: string) {
    const pending = await this.prisma.base.authChallenge.findUnique({
      where: { tokenHash: roleSelectionHash(selectionToken) },
    });
    if (
      !pending?.userId ||
      pending.websiteUserId ||
      pending.purpose !== AuthChallengePurpose.ROLE_SELECTION
    )
      throw unauthorized();
    return this.prisma.base.$transaction(async (tx) => {
      await lockAccount(tx, 'ADMIN', pending.userId!);
      const account = await requireAccount(tx, 'ADMIN', pending.userId!);
      const activeRole = await lockAssignedRole(tx, account.id, roleId);
      // All validation precedes consumption; rollback also covers session/token creation.
      if (pending.sessionId) {
        const session = await tx.session.findFirst({
          where: {
            id: pending.sessionId,
            ...ownerWhere('ADMIN', account.id),
            revokedAt: null,
            deletedAt: null,
          },
        });
        if (!session) throw unauthorized();
        await tx.session.update({
          where: { id: session.id },
          data: {
            activeRoleId: roleId,
            updatedAt: new Date(Math.max(Date.now(), session.updatedAt.getTime() + 1)),
          },
        });
      }
      await this.challenges.consume(
        tx,
        account,
        AuthChallengePurpose.ROLE_SELECTION,
        selectionToken,
      );
      const issued = await this.tokens.issue(tx, account, {
        ...(pending.sessionId ? { sessionId: pending.sessionId } : {}),
        activeRoleId: roleId,
      });
      return {
        ...this.tokens.toResponse(issued),
        authenticated: true,
        activeRole,
        permissions: await resolveRolePermissions(tx, roleId),
        user: {
          id: account.id,
          personId: account.personId,
          firstName: account.person.firstName,
          lastName: account.person.lastName,
        },
      };
    });
  }
  switchRole(identity: AccountPrincipal, roleId: string) {
    if (identity.accountType !== 'ADMIN') throw unauthorized();
    return this.tokens.switchRole(identity, roleId);
  }
}
