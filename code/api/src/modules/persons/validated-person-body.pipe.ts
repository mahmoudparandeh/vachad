import { BadRequestException, type PipeTransform, type Type } from '@nestjs/common';
import { createValidationPipe } from '@common/pipes/validation-pipe.factory';

/** Every alternative passes the same strict pipe; unions never bypass validation. */
export function validatedPersonBody(
  nested: Type<unknown>,
  legacy: Type<unknown>,
  key: string,
): PipeTransform {
  return {
    async transform(value: unknown) {
      if (!value || typeof value !== 'object' || Array.isArray(value))
        throw new BadRequestException({
          code: 'VALIDATION_ERROR',
          message: 'بدنه درخواست باید شیء معتبر باشد',
        });
      const isNested = Object.hasOwn(value, 'person') || Object.hasOwn(value, key);
      const validated: unknown = await createValidationPipe().transform(value, {
        type: 'body',
        metatype: isNested ? nested : legacy,
      });
      return validated;
    },
  };
}
