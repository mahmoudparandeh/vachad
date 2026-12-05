import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
  isUUID,
  registerDecorator,
  type ValidationArguments,
} from 'class-validator';
import { CompanyType } from '@/generated/prisma/enums';
import { MESSAGES } from '@common/constants/messages.fa';
import { IsIranianPhone } from '@common/validators/is-iranian-phone.validator';
import { normalizeReferenceName } from '@modules/reference-data/reference.utils';

function CompanyParent(partial: boolean): PropertyDecorator {
  return (target, propertyName) =>
    registerDecorator({
      name: 'companyParent',
      target: target.constructor,
      propertyName: propertyName.toString(),
      options: { message: MESSAGES.COMPANY_PARENT_RULE },
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          const { type } = args.object as { type?: CompanyType };
          if (partial && value === undefined) return true;
          if (type === CompanyType.TYPE_1) return value === undefined || value === null;
          if (partial && type === undefined && value === null) return true;
          return typeof value === 'string' && isUUID(value, 'all');
        },
      },
    });
}

export class CompanyOptionalFieldsDto {
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'تلفن همراه با اعتبارسنجی و یکسان‌سازی استاندارد پروژه؛ null برای پاک کردن',
    example: '09121234567',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined && value !== null)
  @IsIranianPhone()
  phone?: string | null;

  @ApiPropertyOptional({
    type: Boolean,
    default: true,
    description: 'وضعیت شرکت؛ مقدار JSON بولی و مستقل از وضعیت والد',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsBoolean()
  status?: boolean;

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    uniqueItems: true,
    description:
      'شناسهٔ کاربران حذف‌نشده؛ تکرار ممنوع، [] پاک کردن همه؛ نبود در PATCH حفظ همهٔ تخصیص‌ها',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsArray()
  @ArrayUnique((value: unknown) => (typeof value === 'string' ? value.toLowerCase() : value))
  @IsUUID('all', { each: true })
  representatives?: string[];
}

export class CreateCompanyDto extends CompanyOptionalFieldsDto {
  @ApiProperty({
    example: 'شرکت نمونه',
    minLength: 1,
    maxLength: 120,
    description: 'نام الزامی و غیرخالی؛ فاصله‌ها یکسان می‌شوند، نام یکتا نیست',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeReferenceName(value) : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiProperty({
    enum: CompanyType,
    description: 'نوع شرکت؛ نوع یک ریشه و سایر انواع دارای والد هستند',
  })
  @IsEnum(CompanyType)
  type!: CompanyType;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    description:
      'نوع یک فقط null یا حذف فیلد؛ سایر انواع UUID شرکت والد حذف‌نشده، بدون ترتیب اجباری انواع',
  })
  @CompanyParent(false)
  parentId?: string | null;
}

export class UpdateCompanyDto extends CompanyOptionalFieldsDto {
  @ApiPropertyOptional({
    example: 'شرکت نمونه',
    minLength: 1,
    maxLength: 120,
    description: 'نام جدید؛ null و متن خالی ممنوع',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeReferenceName(value) : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({
    enum: CompanyType,
    description: 'نوع جدید؛ رابطهٔ مؤثر با والد فعلی نیز بررسی می‌شود و والد خودکار پاک نمی‌شود',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsEnum(CompanyType)
  type?: CompanyType;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'والد جدید؛ رابطه با نوع مؤثر بررسی می‌شود، حذف فیلد والد فعلی را حفظ می‌کند',
  })
  @CompanyParent(true)
  parentId?: string | null;
}
