import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsString, Length, Matches, ValidateIf } from 'class-validator';
import { PersonGender } from '@/generated/prisma/enums';
import { IsIranianNationalCode } from '@common/validators/is-iranian-national-code.validator';
import { IsIranianPhone } from '@common/validators/is-iranian-phone.validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
export class PersonLookupDto {
  @ApiProperty({ example: '0012345679', description: 'کد ملی معتبر شخص؛ فقط خواندنی' })
  @IsIranianNationalCode()
  nationalCode!: string;
}
export class PersonInputDto extends PersonLookupDto {
  @ApiProperty({ minLength: 1, maxLength: 120, description: 'نام' })
  @Transform(trim)
  @IsString()
  @Length(1, 120)
  firstName!: string;
  @ApiProperty({ minLength: 1, maxLength: 120, description: 'نام خانوادگی' })
  @Transform(trim)
  @IsString()
  @Length(1, 120)
  lastName!: string;
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 120,
    description: 'نام پدر؛ null برای پاک کردن',
  })
  @ValidateIf((_o, v: unknown) => v !== undefined && v !== null)
  @IsString()
  @Length(0, 120)
  fatherName?: string | null;
  @ApiPropertyOptional({ type: String, nullable: true, description: 'شماره همراه اختیاری' })
  @ValidateIf((_o, v: unknown) => v !== undefined && v !== null)
  @IsIranianPhone()
  phone?: string | null;
  @ApiPropertyOptional({ enum: PersonGender, nullable: true, description: 'جنسیت اختیاری' })
  @ValidateIf((_o, v: unknown) => v !== undefined && v !== null)
  @IsEnum(PersonGender)
  gender?: PersonGender | null;
  @ApiPropertyOptional({
    type: String,
    format: 'date',
    nullable: true,
    example: '2000-02-29',
    description: 'تاریخ تولد میلادی معتبر بدون ساعت',
  })
  @ValidateIf((_o, v: unknown) => v !== undefined && v !== null)
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  birthDate?: string | null;
}
export class UpdatePersonInputDto extends PartialType(PersonInputDto, {
  skipNullProperties: false,
}) {}
