import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, type Person, type PersonGender } from '@/generated/prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { isValidIranianNationalCode, normalizeNationalCode } from '@common/utils/national-code';
import { isValidIranianPhone, normalizeIranianPhone } from '@common/utils/phone';
import { PermissionResolver } from '@modules/rbac/permission-resolver.service';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { PERMISSIONS, type PermissionSlug } from '@common/constants/rbac.constants';
import { PERSON_SELECT, personResponse } from './dto/person-response.dto';

export interface PersonInput {
  firstName: string;
  lastName: string;
  nationalCode: string;
  fatherName?: string | null;
  phone?: string | null;
  gender?: PersonGender | null;
  birthDate?: string | null;
}
export function identityConflict(
  message = 'هویت یا حساب قبلاً ثبت شده یا رزرو است',
): ConflictException {
  return new ConflictException({ code: 'CONFLICT', message });
}
export function translateIdentityError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    const target = JSON.stringify(error.meta ?? {});
    throw identityConflict(
      /phone/.test(target)
        ? 'شماره همراه قبلاً ثبت شده یا رزرو است'
        : /national_code|nationalCode/.test(target)
          ? 'کد ملی قبلاً ثبت شده یا رزرو است'
          : /person_id|personId/.test(target)
            ? 'حساب این شخص قبلاً ثبت شده یا رزرو است'
            : undefined,
    );
  }
  throw error;
}
export function dateOnly(value: string | null | undefined): Date | null | undefined {
  if (value == null) return value;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  )
    throw new BadRequestException({
      code: 'VALIDATION_ERROR',
      message: 'تاریخ تولد باید تاریخ معتبر میلادی به شکل YYYY-MM-DD باشد',
    });
  return date;
}

@Injectable()
export class PersonService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly permissions: PermissionResolver,
  ) {}

  async lookup(code: string) {
    const person = await this.prisma.base.person.findUnique({
      where: { nationalCode: normalizeNationalCode(code), deletedAt: null },
      select: PERSON_SELECT,
    });
    return { exists: person !== null, person: person ? personResponse(person) : null };
  }

  async assertPermission(actor: AuthenticatedUser | undefined, permission: PermissionSlug) {
    // An absent actor is reserved for trusted internal callers, never HTTP controllers.
    if (
      actor &&
      (actor.accountType !== 'ADMIN' ||
        !(await this.permissions.hasPermission(actor.roleId, permission)))
    )
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'مجوز دسترسی به هویت شخص وجود ندارد',
      });
  }

  async resolveIn(
    tx: Prisma.TransactionClient,
    input: PersonInput | undefined,
    personId?: string,
    actor?: AuthenticatedUser,
  ): Promise<Person> {
    await this.assertPermission(actor, PERMISSIONS.PERSONS_READ);
    if (!input) {
      if (!personId)
        throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'هویت شخص الزامی است' });
      return this.requireActive(tx, personId);
    }
    this.validate(input);
    const birthDate = dateOnly(input.birthDate);
    const nationalCode = normalizeNationalCode(input.nationalCode);
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtextextended(${'person:' + nationalCode},0))`;
    await tx.$queryRaw`SELECT id FROM persons WHERE national_code=${nationalCode} FOR UPDATE`;
    const existing = await tx.person.findUnique({ where: { nationalCode } });
    if (existing?.deletedAt) throw identityConflict('کد ملی شخص حذف شده همچنان رزرو است');
    if (personId && existing?.id !== personId)
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'شناسه شخص و کد ملی باید متعلق به یک شخص باشند',
      });
    if (existing) return existing;
    await this.assertPermission(actor, PERMISSIONS.PERSONS_CREATE);
    return tx.person.create({
      data: {
        ...input,
        nationalCode,
        phone: input.phone == null ? null : normalizeIranianPhone(input.phone),
        birthDate: birthDate ?? null,
      },
    });
  }

  async findOrCreate(input: PersonInput): Promise<Person> {
    try {
      return await this.prisma.base.$transaction((tx) => this.findOrCreateIn(tx, input));
    } catch (error) {
      return translateIdentityError(error);
    }
  }

  async findOrCreateIn(tx: Prisma.TransactionClient, input: PersonInput): Promise<Person> {
    this.validate(input);
    const nationalCode = normalizeNationalCode(input.nationalCode);
    const phone = input.phone == null ? input.phone : normalizeIranianPhone(input.phone);
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtextextended(${'person:' + nationalCode},0))`;
    await tx.$queryRaw`SELECT id FROM persons WHERE national_code=${nationalCode} FOR UPDATE`;
    const existing = await tx.person.findUnique({ where: { nationalCode } });
    const birthDate = dateOnly(input.birthDate);
    if (existing) {
      if (
        existing.deletedAt ||
        existing.firstName !== input.firstName ||
        existing.lastName !== input.lastName ||
        (phone !== undefined && existing.phone !== phone) ||
        (input.fatherName !== undefined && existing.fatherName !== input.fatherName) ||
        (input.gender !== undefined && existing.gender !== input.gender) ||
        (birthDate !== undefined &&
          (existing.birthDate?.getTime() ?? null) !== (birthDate?.getTime() ?? null))
      )
        throw identityConflict(
          'Existing identity differs or is deleted; no values were overwritten',
        );
      return existing;
    }
    return tx.person.create({
      data: { ...input, nationalCode, phone: phone ?? null, birthDate: birthDate ?? null },
    });
  }

  async requireActive(tx: Prisma.TransactionClient, id: string): Promise<Person> {
    await tx.$queryRaw`SELECT id FROM persons WHERE id=${id}::uuid FOR UPDATE`;
    const person = await tx.person.findUnique({ where: { id, deletedAt: null } });
    if (!person) throw new NotFoundException({ code: 'NOT_FOUND', message: 'شخص یافت نشد' });
    return person;
  }

  async updateIn(tx: Prisma.TransactionClient, id: string, input: Partial<PersonInput>) {
    const current = await this.requireActive(tx, id);
    this.validate({
      ...current,
      birthDate: current.birthDate?.toISOString().slice(0, 10) ?? null,
      ...input,
    });
    const { birthDate, ...rest } = input;
    const updated = await tx.person.update({
      where: { id },
      data: {
        ...rest,
        ...(input.nationalCode !== undefined
          ? { nationalCode: normalizeNationalCode(input.nationalCode) }
          : {}),
        ...(input.phone !== undefined
          ? { phone: input.phone === null ? null : normalizeIranianPhone(input.phone) }
          : {}),
        ...(birthDate !== undefined ? { birthDate: dateOnly(birthDate) ?? null } : {}),
      },
    });
    // A proof of the old destination/identifier cannot authorize a credential change.
    // Consume proofs for both explicit accounts, preserving their passwords/status/sessions.
    if (updated.phone !== current.phone || updated.nationalCode !== current.nationalCode) {
      const where = {
        consumedAt: null,
        OR: [{ user: { personId: id } }, { websiteUser: { personId: id } }],
      };
      const consumedAt = new Date();
      await tx.otpVerification.updateMany({ where, data: { consumedAt } });
      await tx.authChallenge.updateMany({ where, data: { consumedAt } });
    }
    return updated;
  }

  private validate(input: PersonInput) {
    if (
      !input.firstName?.trim() ||
      input.firstName.length > 120 ||
      !input.lastName?.trim() ||
      input.lastName.length > 120 ||
      !isValidIranianNationalCode(input.nationalCode ?? '') ||
      (input.phone != null && !isValidIranianPhone(input.phone)) ||
      (input.fatherName != null && input.fatherName.length > 120) ||
      (input.gender != null && !['MALE', 'FEMALE', 'OTHER', 'NOT_SPECIFIED'].includes(input.gender))
    )
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'اطلاعات هویتی شخص نامعتبر است',
      });
  }
}
