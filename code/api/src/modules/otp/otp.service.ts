import { createHmac, timingSafeEqual } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthConfig, OtpConfig } from '@config/configuration';
import type { OtpPurpose } from '@/generated/prisma/enums';
import type { AuthTransaction } from '@modules/auth/auth-transaction';
import { ownerWhere, type Account } from '@modules/auth/account-context';
import { legacyProofAllowed } from '@modules/auth/legacy-compatibility';
import { OTP_PROVIDER, type OtpProvider } from './otp-provider.interface';

@Injectable()
export class OtpService {
  constructor(
    private readonly config: ConfigService,
    @Inject(OTP_PROVIDER) private readonly provider: OtpProvider,
  ) {}
  response() {
    const otp = this.config.getOrThrow<OtpConfig>('otp');
    return { expiresIn: otp.expiresIn, resendAfter: otp.resendCooldown };
  }
  async request(tx: AuthTransaction, account: Account, purpose: OtpPurpose) {
    const otp = this.config.getOrThrow<OtpConfig>('otp');
    const owner = ownerWhere(account.accountType, account.id);
    if (!account.person.phone) return this.response();
    const latest = await tx.otpVerification.findFirst({
      where: { ...owner, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    // Suppress delivery, but keep the public outcome identical for unavailable identities.
    if (latest && latest.createdAt.getTime() + otp.resendCooldown * 1000 > Date.now())
      return this.response();
    const now = new Date();
    await tx.otpVerification.updateMany({
      where: { ...owner, consumedAt: null },
      data: { consumedAt: now },
    });
    await tx.authChallenge.updateMany({
      where: { ...owner, consumedAt: null },
      data: { consumedAt: now },
    });
    const code = this.provider.generate();
    await tx.otpVerification.create({
      data: {
        ...owner,
        phone: account.person.phone,
        purpose,
        codeHash: this.hash(account, purpose, code),
        expiresAt: new Date(Date.now() + otp.expiresIn * 1000),
      },
    });
    await this.provider.send({ phone: account.person.phone, purpose, code });
    return this.response();
  }
  async verify(
    tx: AuthTransaction,
    account: Account,
    purpose: OtpPurpose,
    code: string,
  ): Promise<boolean> {
    const otp = this.config.getOrThrow<OtpConfig>('otp');
    if (!account.person.phone) return false;
    const row = await tx.otpVerification.findFirst({
      where: {
        ...ownerWhere(account.accountType, account.id),
        phone: account.person.phone,
        purpose,
        deletedAt: null,
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!row || row.expiresAt.getTime() <= Date.now() || row.attempts >= otp.maxAttempts)
      return false;
    const matches = (hash: string) => {
      const actual = Buffer.from(hash);
      const expected = Buffer.from(row.codeHash);
      return actual.length === expected.length && timingSafeEqual(actual, expected);
    };
    const valid =
      matches(this.hash(account, purpose, code)) ||
      (account.accountType === 'ADMIN' &&
        legacyProofAllowed(
          row.createdAt,
          row.expiresAt,
          this.config.getOrThrow<AuthConfig>('auth'),
          otp.expiresIn,
        ) &&
        matches(this.hash(account, purpose, code, true)));
    await tx.otpVerification.update({
      where: { id: row.id },
      data: {
        attempts: { increment: 1 },
        ...(valid ? { verifiedAt: new Date(), consumedAt: new Date() } : {}),
      },
    });
    return valid;
  }
  private hash(account: Account, purpose: OtpPurpose, code: string, legacy = false) {
    return createHmac('sha256', this.config.getOrThrow<string>('jwt.refreshSecret'))
      .update(
        JSON.stringify(
          legacy
            ? ['otp', account.id, account.person.phone, purpose, code]
            : ['otp', account.accountType, account.id, account.person.phone, purpose, code],
        ),
      )
      .digest('hex');
  }
}
