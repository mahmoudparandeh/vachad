import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsObject, IsUUID, ValidateIf, ValidateNested } from 'class-validator';
import { UserStatus } from '@/generated/prisma/enums';
import { PersonInputDto, UpdatePersonInputDto } from '@modules/persons/dto/person-input.dto';

export class UserInputDto {
  @ApiProperty({ type: String, format: 'uuid', description: 'نقش مجاز حساب مدیر' })
  @IsUUID('all')
  roleId!: string;
  @ApiPropertyOptional({ enum: UserStatus, default: 'ACTIVE', description: 'وضعیت مستقل حساب' })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsEnum(UserStatus)
  status?: UserStatus;
  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'فایل تصویر فعال متعلق به درخواست‌کننده؛ فقط حساب مدیر',
  })
  @ValidateIf((_o, v: unknown) => v !== undefined && v !== null)
  @IsUUID('all')
  avatarFileId?: string | null;
}
export class UpdateUserInputDto extends PartialType(UserInputDto, { skipNullProperties: false }) {
  @ApiPropertyOptional({ description: 'حذف تصویر فعلی حساب', type: Boolean })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsBoolean()
  removeAvatar?: boolean;
}
export class CreateUnifiedUserDto {
  @ApiProperty({
    type: PersonInputDto,
    description: 'هویت؛ مقادیر ثبت شده شخص موجود معتبر و بدون تغییر هستند',
  })
  @IsObject()
  @ValidateNested()
  @Type(() => PersonInputDto)
  person!: PersonInputDto;
  @ApiProperty({ type: UserInputDto, description: 'حساب مدیر بدون رمز عبور اولیه' })
  @IsObject()
  @ValidateNested()
  @Type(() => UserInputDto)
  user!: UserInputDto;
  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    description: 'در صورت ارسال باید متعلق به همان کد ملی باشد',
  })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsUUID('all')
  personId?: string;
}
export class UpdateUnifiedUserDto {
  @ApiPropertyOptional({
    type: UpdatePersonInputDto,
    description: 'ویرایش هویت مشترک شخص فعلی با persons.update',
  })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => UpdatePersonInputDto)
  person?: UpdatePersonInputDto;
  @ApiPropertyOptional({
    type: UpdateUserInputDto,
    description: 'تنظیمات مستقل حساب؛ تغییر وضعیت نیازمند users.change-status است',
  })
  @ValidateIf((_o, v: unknown) => v !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => UpdateUserInputDto)
  user?: UpdateUserInputDto;
}
