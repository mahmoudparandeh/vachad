import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';

import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import { normalizeNationalCode } from '@common/utils/national-code';
import { UserStatus } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';
import { OtpPurpose } from '@/generated/prisma/enums';
import { OtpService } from '@modules/otp/otp.service';
import { lockUser, requireActiveUser, revokeUserAccess, unauthorized } from './auth-transaction';
import { AuthChallengePurpose } from '@/generated/prisma/enums';
import { ChallengeService } from './challenge.service';
import { TokenService } from './token.service';
import { PasswordService } from './password.service';
import { FilesService } from '@modules/files/files.service';
import { PermissionResolver } from '@modules/rbac/permission-resolver.service';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { maskNationalCode, maskPhone } from '@common/utils/mask';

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

  refresh(token: string) {
    return this.tokens.refresh(token);
  }

  async logout(user: AuthenticatedUser, all = false) {
    await this.prisma.base.$transaction(async (tx) => {
      await lockUser(tx, user.id);
      if (all) {
        await revokeUserAccess(tx, user.id);
        return;
      }
      await tx.session.updateMany({
        where: { id: user.sessionId, userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await tx.refreshToken.updateMany({
        where: { sessionId: user.sessionId, userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });
  }

  async me(identity: AuthenticatedUser) {
    const user = await this.prisma.client.user.findFirst({
      where: { id: identity.id, status: UserStatus.ACTIVE, role: { deletedAt: null } },
      include: { role: true, avatarFile: true },
    });
    if (!user) throw unauthorized();
    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      nationalCode: maskNationalCode(user.nationalCode),
      phone: maskPhone(user.phone),
      status: user.status,
      hasPassword: user.password !== null,
      role: { id: user.role.id, name: user.role.name, slug: user.role.slug },
      permissions: [...(await this.permissions.getPermissionSlugs(user.roleId))],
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

  private async findUserId(nationalCode: string) {
    const user = await this.prisma.client.user.findUnique({
      where: { nationalCode: normalizeNationalCode(nationalCode) },
      select: { id: true },
    });
    if (!user) throw unauthorized();
    return user.id;
  }

  async verifyOtp(nationalCode: string, code: string, purpose: OtpPurpose) {
    const id = await this.findUserId(nationalCode);
    const result = await this.prisma.base.$transaction(async (tx) => {
      await lockUser(tx, id);
      const user = await requireActiveUser(tx, id);
      if ((purpose === OtpPurpose.FIRST_PASSWORD_SETUP) !== (user.password === null))
        throw unauthorized(MESSAGES.PASSWORD_FLOW_INVALID);
      if (!(await this.otp.verify(tx, user, purpose, code))) return null;
      if (purpose === OtpPurpose.LOGIN)
        return this.tokens.toResponse(await this.tokens.issue(tx, id));
      return this.challenges.issue(tx, id, purpose);
    });
    if (!result) throw unauthorized(MESSAGES.OTP_INVALID);
    return result;
  }

  async setPassword(
    nationalCode: string,
    challenge: string,
    password: string,
    purpose: AuthChallengePurpose,
  ) {
    const id = await this.findUserId(nationalCode);
    const hashed = await this.passwords.hash(password);
    return this.prisma.base.$transaction(async (tx) => {
      await lockUser(tx, id);
      const user = await requireActiveUser(tx, id);
      if ((purpose === AuthChallengePurpose.FIRST_PASSWORD_SETUP) !== (user.password === null))
        throw unauthorized(MESSAGES.PASSWORD_FLOW_INVALID);
      await this.challenges.consume(tx, id, purpose, challenge);
      await tx.user.update({ where: { id }, data: { password: hashed } });
      if (purpose === AuthChallengePurpose.FORGOT_PASSWORD) {
        await revokeUserAccess(tx, id);
        return undefined;
      }
      return this.tokens.toResponse(await this.tokens.issue(tx, id));
    });
  }

  async loginPassword(nationalCode: string, password: string) {
    const id = await this.findUserId(nationalCode);
    const current = await this.prisma.client.user.findUnique({
      where: { id },
      select: { password: true },
    });
    if (!current?.password || !(await this.passwords.verify(password, current.password)))
      throw unauthorized();
    return this.prisma.base.$transaction(async (tx) => {
      await lockUser(tx, id);
      const user = await requireActiveUser(tx, id);
      if (user.password !== current.password) throw unauthorized();
      return this.tokens.toResponse(await this.tokens.issue(tx, id));
    });
  }

  async requestOtp(nationalCode: string, purpose: OtpPurpose) {
    const user = await this.prisma.client.user.findUnique({
      where: { nationalCode: normalizeNationalCode(nationalCode) },
      select: { id: true },
    });
    if (!user) throw unauthorized();
    return this.prisma.base.$transaction(
      async (tx) => {
        await lockUser(tx, user.id);
        const current = await requireActiveUser(tx, user.id);
        if ((purpose === OtpPurpose.FIRST_PASSWORD_SETUP) !== (current.password === null))
          throw unauthorized(MESSAGES.PASSWORD_FLOW_INVALID);
        return this.otp.request(tx, current, purpose);
      },
      { timeout: 15000 },
    );
  }

  async identify(nationalCode: string) {
    const user = await this.prisma.client.user.findUnique({
      where: { nationalCode: normalizeNationalCode(nationalCode) },
      select: { password: true, status: true, role: { select: { deletedAt: true } } },
    });
    if (!user)
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: MESSAGES.USER_NOT_FOUND,
      });
    if (user.status !== UserStatus.ACTIVE || !user.role || user.role.deletedAt) {
      throw new UnauthorizedException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: MESSAGES.INVALID_CREDENTIALS,
      });
    }
    return user.password === null
      ? { flow: 'FIRST_PASSWORD_SETUP', methods: ['OTP'] }
      : { flow: 'LOGIN', methods: ['PASSWORD', 'OTP'] };
  }
}
