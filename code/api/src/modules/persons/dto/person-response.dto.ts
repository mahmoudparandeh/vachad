import { ApiProperty } from '@nestjs/swagger';
import { PersonGender } from '@/generated/prisma/enums';
import { SuccessEnvelopeDto } from '@common/dto/success-envelope.dto';
import type { Person } from '@/generated/prisma/client';

export const PERSON_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  nationalCode: true,
  fatherName: true,
  phone: true,
  gender: true,
  birthDate: true,
} as const;
export function personResponse(person: Pick<Person, keyof typeof PERSON_SELECT>) {
  return {
    id: person.id,
    firstName: person.firstName,
    lastName: person.lastName,
    nationalCode: person.nationalCode,
    fatherName: person.fatherName,
    phone: person.phone,
    gender: person.gender,
    birthDate: person.birthDate?.toISOString().slice(0, 10) ?? null,
  };
}
export class PersonResponseDto {
  @ApiProperty({ format: 'uuid', description: 'شناسه شخص' }) id!: string;
  @ApiProperty({ description: 'نام واقعی ثبت شده' }) firstName!: string;
  @ApiProperty({ description: 'نام خانوادگی واقعی ثبت شده' }) lastName!: string;
  @ApiProperty({ description: 'کد ملی کامل' }) nationalCode!: string;
  @ApiProperty({ type: String, nullable: true, description: 'نام پدر' }) fatherName!: string | null;
  @ApiProperty({ type: String, nullable: true, description: 'شماره همراه کامل' }) phone!:
    string | null;
  @ApiProperty({ enum: PersonGender, nullable: true, description: 'جنسیت' })
  gender!: PersonGender | null;
  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description: 'تاریخ تولد بدون ساعت',
  })
  birthDate!: string | null;
}
export class PersonLookupResponseDto {
  @ApiProperty({ description: 'وجود شخص حذف نشده' }) exists!: boolean;
  @ApiProperty({ type: PersonResponseDto, nullable: true, description: 'هویت ثبت شده یا null' })
  person!: PersonResponseDto | null;
}
export class PersonLookupEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: PersonLookupResponseDto }) data!: PersonLookupResponseDto;
}
