import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { normalizeReferenceName } from '../reference.utils';

export class CreateReferenceDto {
  @ApiProperty({
    example: 'تهران',
    minLength: 1,
    maxLength: 120,
    description:
      'نام غیرخالی؛ فاصله‌های اضافی حذف می‌شوند. نام در هر والد حتی پس از حذف نرم رزرو است.',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeReferenceName(value) : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    default: null,
    description: 'والد حذف‌نشده از همین مجموعه؛ null برای ریشه',
  })
  @IsOptional()
  @IsUUID('all')
  parentId?: string | null;

  @ApiPropertyOptional({
    type: Boolean,
    default: true,
    description: 'وضعیت؛ مقدار JSON بولی. فرزند فعال نیاز به والد فعال دارد.',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsBoolean()
  status?: boolean;
}

export class UpdateReferenceDto {
  @ApiPropertyOptional({
    example: 'تهران',
    minLength: 1,
    maxLength: 120,
    description: 'نام جدید؛ مقدار null یا نام خالی مجاز نیست.',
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
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'والد جدید از همین مجموعه؛ null برای انتقال به ریشه؛ خود یا زیرمجموعه مجاز نیست.',
  })
  @IsOptional()
  @IsUUID('all')
  parentId?: string | null;

  @ApiPropertyOptional({
    type: Boolean,
    description: 'وضعیت جدید؛ غیرفعال کردن رکورد با فرزند فعال ممنوع است.',
  })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsBoolean()
  status?: boolean;
}
