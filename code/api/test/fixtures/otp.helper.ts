import { randomInt } from 'node:crypto';
import type { OtpDelivery, OtpProvider } from '@modules/otp/otp-provider.interface';

/** Injected only by the test harness. Production code has no test OTP path. */
export class TestOtpProvider implements OtpProvider {
  private readonly codes = new Map<string, string>();
  generate() {
    return String(randomInt(100000, 999999));
  }
  async send(delivery: OtpDelivery) {
    this.codes.set(delivery.phone, delivery.code);
  }
  codeFor(phone: string) {
    const code = this.codes.get(phone);
    if (!code) throw new Error('Test delivery missing');
    return code;
  }
}
export const testOtp = new TestOtpProvider();
