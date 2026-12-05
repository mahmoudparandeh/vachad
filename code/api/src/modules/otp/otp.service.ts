import { createHmac, timingSafeEqual } from 'node:crypto';
import { HttpException, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { OtpConfig } from '@config/configuration';
import type { User } from '@/generated/prisma/client';
import type { OtpPurpose } from '@/generated/prisma/enums';
import type { AuthTransaction } from '@modules/auth/auth-transaction';
import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import { OTP_PROVIDER, type OtpProvider } from './otp-provider.interface';

@Injectable()
export class OtpService {
  constructor(
    private readonly config: ConfigService,
    @Inject(OTP_PROVIDER) private readonly provider: OtpProvider,
  ) {}
  async request(tx: AuthTransaction, user: User, purpose: OtpPurpose) {
    const otp = this.config.getOrThrow<OtpConfig>('otp');
    const latest = await tx.otpVerification.findFirst({
      where: { userId: user.id, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (latest && latest.createdAt.getTime() + otp.resendCooldown * 1000 > Date.now()) {
      throw new HttpException(
        { code: ERROR_CODES.TOO_MANY_REQUESTS, message: MESSAGES.OTP_COOLDOWN },
        429,
      );
    }
    const now = new Date();
    await tx.otpVerification.updateMany({
      where: { userId: user.id, consumedAt: null },
      data: { consumedAt: now },
    });
    // Issuing a new OTP invalidates older password-change challenges too.
    await tx.authChallenge.updateMany({
      where: { userId: user.id, consumedAt: null },
      data: { consumedAt: now },
    });
    const code = this.provider.generate();
    await tx.otpVerification.create({
      data: {
        userId: user.id,
        phone: user.phone,
        purpose,
        codeHash: this.hash(user, purpose, code),
        expiresAt: new Date(Date.now() + otp.expiresIn * 1000),
      },
    });
    await this.provider.send({ phone: user.phone, purpose, code });
    return { expiresIn: otp.expiresIn, resendAfter: otp.resendCooldown };
  }
  /** Returns false so the caller can COMMIT attempt counters before returning 401. */
  async verify(
    tx: AuthTransaction,
    user: User,
    purpose: OtpPurpose,
    code: string,
  ): Promise<boolean> {
    const otp = this.config.getOrThrow<OtpConfig>('otp');
    const row = await tx.otpVerification.findFirst({
      where: { userId: user.id, phone: user.phone, purpose, deletedAt: null, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!row || row.expiresAt.getTime() <= Date.now() || row.attempts >= otp.maxAttempts)
      return false;
    const actual = Buffer.from(this.hash(user, purpose, code));
    const expected = Buffer.from(row.codeHash);
    const valid = actual.length === expected.length && timingSafeEqual(actual, expected);
    await tx.otpVerification.update({
      where: { id: row.id },
      data: {
        attempts: { increment: 1 },
        ...(valid ? { verifiedAt: new Date(), consumedAt: new Date() } : {}),
      },
    });
    return valid;
  }
  private hash(user: User, purpose: OtpPurpose, code: string): string {
    return createHmac('sha256', this.config.getOrThrow<string>('jwt.refreshSecret'))
      .update(JSON.stringify(['otp', user.id, user.phone, purpose, code]))
      .digest('hex');
  }
}
