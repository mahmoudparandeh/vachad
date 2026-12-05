import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { compare, hash } from 'bcryptjs';

import type { JwtConfig } from '@config/configuration';
import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';

@Injectable()
export class PasswordService {
  constructor(private readonly configService: ConfigService) {}

  private get config(): JwtConfig {
    return this.configService.getOrThrow<JwtConfig>('jwt');
  }

  get minimumLength(): number {
    return this.config.passwordMinLength;
  }

  async hash(plain: string): Promise<string> {
    if (plain.length < this.minimumLength || Buffer.byteLength(plain, 'utf8') > 72) {
      throw new BadRequestException({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: MESSAGES.VALIDATION_FAILED,
        errors: [
          {
            field: 'password',
            message:
              plain.length < this.minimumLength
                ? MESSAGES.PASSWORD_TOO_SHORT
                : MESSAGES.PASSWORD_TOO_LONG,
          },
        ],
      });
    }
    return hash(plain, this.config.passwordHashRounds);
  }

  async verify(plain: string, hashed: string): Promise<boolean> {
    if (
      Buffer.byteLength(plain, 'utf8') > 72 ||
      !/^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/.test(hashed)
    )
      return false;
    return compare(plain, hashed);
  }
}
