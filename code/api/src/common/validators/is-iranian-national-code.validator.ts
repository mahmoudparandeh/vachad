import { registerDecorator, type ValidationOptions } from 'class-validator';

import { VALIDATION_CONSTRAINT_MESSAGES } from '@common/constants/messages.fa';
import { isValidIranianNationalCode } from '@common/utils/national-code';

/** Validates the Iranian national code checksum (not just the length). */
export function IsIranianNationalCode(options?: ValidationOptions): PropertyDecorator {
  return (target: object, propertyName: string | symbol): void => {
    registerDecorator({
      name: 'isIranianNationalCode',
      target: target.constructor,
      propertyName: propertyName.toString(),
      options: {
        ...options,
        message:
          options?.message ??
          VALIDATION_CONSTRAINT_MESSAGES.isIranianNationalCode ??
          'کد ملی وارد شده معتبر نیست.',
      },
      validator: {
        validate(value: unknown): boolean {
          return typeof value === 'string' && isValidIranianNationalCode(value);
        },
      },
    });
  };
}
