import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsEnum, IsObject, IsUUID, ValidateIf, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { PersonInputDto, UpdatePersonInputDto } from '@modules/persons/dto/person-input.dto';
import { CompanionRelationship } from '@/generated/prisma/enums';

export const COMPANION_RELATIONSHIP_DESCRIPTION =
  'CHILD: فرزند؛ FATHER: پدر؛ MOTHER: مادر؛ SPOUSE: همسر';
export class PersonnelCompanionInputDto {
  @ApiProperty({
    type: String,
    format: 'uuid',
    description: 'شناسه پرونده پرسنلی موجود و حذف‌نشده؛ تایید وضعیت والد لازم نیست',
  })
  @IsUUID('all')
  parentId!: string;
  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description: 'شهر فعال و حذف‌نشده؛ null برای حذف ارتباط',
  })
  @ValidateIf((_o, value: unknown) => value !== undefined && value !== null)
  @IsUUID('all')
  cityId?: string | null;
  @ApiProperty({
    enum: CompanionRelationship,
    example: 'CHILD',
    description: COMPANION_RELATIONSHIP_DESCRIPTION,
  })
  @IsEnum(CompanionRelationship)
  relationship!: CompanionRelationship;
}
export class CreateCompanionDto extends PersonnelCompanionInputDto {
  @ApiProperty({
    type: String,
    format: 'uuid',
    description: 'شناسه شخص موجود برای قرارداد قدیمی انتخاب شخص',
  })
  @IsUUID('all')
  personId!: string;
}
export class UpdateCompanionDto extends PartialType(PersonnelCompanionInputDto, {
  skipNullProperties: false,
}) {}
export class CreateUnifiedCompanionDto {
  @ApiProperty({ type: PersonInputDto, description: 'هویت مشترک شخص همراه' })
  @IsObject()
  @ValidateNested()
  @Type(() => PersonInputDto)
  person!: PersonInputDto;
  @ApiProperty({ type: PersonnelCompanionInputDto, description: 'اطلاعات همراه' })
  @IsObject()
  @ValidateNested()
  @Type(() => PersonnelCompanionInputDto)
  companion!: PersonnelCompanionInputDto;
  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    description: 'باید با کد ملی ارسالی مطابق باشد',
  })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsUUID('all')
  personId?: string;
}
export class UpdateUnifiedCompanionDto {
  @ApiPropertyOptional({
    type: UpdatePersonInputDto,
    description: 'ویرایش شخص فعلی؛ تغییر اتصال شخص مجاز نیست',
  })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => UpdatePersonInputDto)
  person?: UpdatePersonInputDto;
  @ApiPropertyOptional({ type: UpdateCompanionDto, description: 'ویرایش مستقل اطلاعات همراه' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => UpdateCompanionDto)
  companion?: UpdateCompanionDto;
}
