import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsUUID,
  Validate,
  ValidateIf,
  ValidatorConstraint,
  type ValidationArguments,
  type ValidatorConstraintInterface,
} from 'class-validator';
import { BadRequestException } from '@nestjs/common';

@ValidatorConstraint({ name: 'exclusiveRoleInputs' })
class ExclusiveRoleInputs implements ValidatorConstraintInterface {
  validate(_value: unknown, args: ValidationArguments) {
    const input = args.object as RoleAssignmentsDto;
    return input.roleId === undefined || input.roleIds === undefined;
  }
  defaultMessage() {
    return 'roleId و roleIds نباید هم‌زمان ارسال شوند.';
  }
}
export class RoleAssignmentsDto {
  @ApiPropertyOptional({
    type: 'array',
    items: { type: 'string', format: 'uuid' },
    uniqueItems: true,
    description:
      'نقش‌های حساب مدیر؛ در ایجاد باید این فهرست یا نام مستعار قدیمی roleId ارسال شود. فهرست خالی با رعایت حفاظت مدیر کل مجاز است.',
  })
  @ValidateIf(
    (input: RoleAssignmentsDto, value: unknown) =>
      value !== undefined || input.roleId === undefined,
  )
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  @Validate(ExclusiveRoleInputs)
  roleIds?: string[];

  @ApiPropertyOptional({
    format: 'uuid',
    deprecated: true,
    description: 'نام مستعار ورودی قدیمی برای فهرست تک‌عضوی؛ با roleIds قابل جمع نیست.',
  })
  @ValidateIf((_input, value: unknown) => value !== undefined)
  @IsUUID('all')
  roleId?: string;
}
export function requestedRoleIds(
  input: { roleId?: string; roleIds?: string[] },
  required = false,
): string[] | undefined {
  if (input.roleId !== undefined && input.roleIds !== undefined)
    throw new BadRequestException({
      code: 'AMBIGUOUS_ROLE_ASSIGNMENT',
      message: 'roleId و roleIds نباید هم‌زمان ارسال شوند.',
    });
  const ids = input.roleIds ?? (input.roleId !== undefined ? [input.roleId] : undefined);
  if (
    (required && ids === undefined) ||
    (ids !== undefined && (!Array.isArray(ids) || new Set(ids).size !== ids.length))
  )
    throw new BadRequestException({
      code: 'INVALID_ROLE_ASSIGNMENT',
      message: 'فهرست نقش‌ها الزامی است و نباید شناسه تکراری داشته باشد.',
    });
  return ids;
}
