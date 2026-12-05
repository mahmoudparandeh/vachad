import { registerDecorator, type ValidationOptions } from 'class-validator';

import { VALIDATION_CONSTRAINT_MESSAGES } from '@common/constants/messages.fa';
import { isValidIranianPhone } from '@common/utils/phone';

/** Accepts `09xxxxxxxxx`, `9xxxxxxxxx`, `+989...` and `00989...`. */
export function IsIranianPhone(options?: ValidationOptions): PropertyDecorator {
  return (target: object, propertyName: string | symbol): void => {
    registerDecorator({
      name: 'isIranianPhone',
      target: target.constructor,
      propertyName: propertyName.toString(),
      options: {
        ...options,
        message:
          options?.message ??
          VALIDATION_CONSTRAINT_MESSAGES.isIranianPhone ??
          'شماره تلفن وارد شده معتبر نیست.',
      },
      validator: {
        validate(value: unknown): boolean {
          return typeof value === 'string' && isValidIranianPhone(value);
        },
      },
    });
  };
}
