import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import {
  PersonService,
  type PersonInput,
  translateIdentityError,
} from '@modules/persons/person.service';
import { normalizePagination, buildPaginationMeta } from '@common/utils/pagination';
import { Prisma } from '@/generated/prisma/client';
import {
  REFERENCE_RESOURCES,
  type ReferenceModel,
} from '@modules/reference-data/reference.service';
import type {
  CreatePersonnelDto,
  PersonnelOptionalDto,
  UpdatePersonnelDto,
} from './dto/personnel-write.dto';
import type { PersonnelAllQueryDto, PersonnelQueryDto } from './dto/personnel-query.dto';
import type { PersonnelResponseDto } from './dto/personnel-response.dto';
import type {
  CreateUnifiedPersonnelDto,
  UpdateUnifiedPersonnelDto,
} from './dto/personnel-write.dto';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { PERMISSIONS } from '@common/constants/rbac.constants';
import { PERSON_SELECT, personResponse } from '@modules/persons/dto/person-response.dto';

const REFERENCE_SELECT = { id: true, name: true, deletedAt: true } as const;
const SELECT = {
  id: true,
  personId: true,
  companyId: true,
  personnelCode: true,
  cityId: true,
  unitId: true,
  positionId: true,
  fieldId: true,
  status: true,
  organizationalStatus: true,
  createdAt: true,
  updatedAt: true,
  person: {
    select: PERSON_SELECT,
  },
  company: { select: { id: true, name: true, type: true } },
  city: { select: REFERENCE_SELECT },
  unit: { select: REFERENCE_SELECT },
  position: { select: REFERENCE_SELECT },
  field: { select: REFERENCE_SELECT },
} as const satisfies Prisma.PersonnelProfileSelect;
type Row = Prisma.PersonnelProfileGetPayload<{ select: typeof SELECT }>;
const VISIBLE = {
  deletedAt: null,
  person: { deletedAt: null },
  company: { deletedAt: null },
} as const;
const REFERENCES = ['city', 'unit', 'position', 'field'] as const;
type CreateInput =
  | CreatePersonnelDto
  | ({ person: PersonInput; companyId: string; personnelCode: string } & PersonnelOptionalDto);

@Injectable()
export class PersonnelService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly persons: PersonService,
  ) {}
  async create(request: CreateInput | CreateUnifiedPersonnelDto, actor?: AuthenticatedUser) {
    const input = 'personnel' in request ? request.personnel : request;
    if (!input.personnelCode?.trim() || input.personnelCode.trim().length > 50)
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Invalid personnel code',
      });
    try {
      return await this.mutate(async (tx) => {
        await this.assertReferences(tx, input);
        await this.assertCompany(tx, input.companyId, 'person' in request);
        const person =
          'personnel' in request
            ? await this.persons.resolveIn(tx, request.person, request.personId, actor)
            : actor
              ? await this.persons.resolveIn(
                  tx,
                  'person' in request ? request.person : undefined,
                  'personId' in request ? request.personId : undefined,
                  actor,
                )
              : 'personId' in request
                ? await this.persons.requireActive(tx, request.personId)
                : await this.persons.findOrCreateIn(tx, request.person);
        const row = await tx.personnelProfile.create({
          data: {
            personId: person.id,
            companyId: input.companyId,
            personnelCode: input.personnelCode.trim(),
            ...this.optionalData(input),
          },
          select: SELECT,
        });
        return this.response(row);
      });
    } catch (error) {
      return this.translate(error);
    }
  }
  list(query: PersonnelQueryDto = {}) {
    return this.findAll(query);
  }

  async findAll(query: PersonnelQueryDto) {
    const pagination = normalizePagination(query);
    const where = this.where(query);
    return this.prisma.base.$transaction(
      async (tx) => {
        const total = await tx.personnelProfile.count({ where });
        const items = await tx.personnelProfile.findMany({
          where,
          select: SELECT,
          orderBy: this.order(query),
          skip: pagination.skip,
          take: pagination.take,
        });
        return {
          items: items.map((row) => this.response(row)),
          meta: buildPaginationMeta(total, pagination),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  async all(query: PersonnelAllQueryDto): Promise<PersonnelResponseDto[]> {
    const rows = await this.prisma.base.personnelProfile.findMany({
      where: this.where(query),
      select: SELECT,
      orderBy: this.order(query),
    });
    return rows.map((row) => this.response(row));
  }

  findOne(id: string) {
    return this.read(this.prisma.base, id);
  }

  async update(
    id: string,
    request: UpdatePersonnelDto | UpdateUnifiedPersonnelDto,
    actor?: AuthenticatedUser,
  ) {
    const nested = 'person' in request || 'personnel' in request;
    const identity = nested ? request.person : undefined;
    const dto = nested ? (request.personnel ?? {}) : (request as UpdatePersonnelDto);
    if (identity !== undefined)
      await this.persons.assertPermission(actor, PERMISSIONS.PERSONS_UPDATE);
    try {
      return await this.mutate(async (tx) => {
        await tx.$queryRaw`SELECT id FROM personnel_profiles WHERE id=${id}::uuid FOR UPDATE`;
        const existing = await this.read(tx, id);
        await this.assertReferences(tx, dto);
        if (dto.companyId !== undefined) await this.assertCompany(tx, dto.companyId);
        // Only provided fields are written. The database checks effective company/code,
        // including company-only changes and values reserved by deleted profiles.
        if (identity !== undefined) await this.persons.updateIn(tx, existing.personId, identity);
        if (Object.keys(dto).length)
          await tx.personnelProfile.update({
            where: { id, deletedAt: null },
            data: {
              ...this.optionalData(dto),
              ...(dto.companyId !== undefined ? { companyId: dto.companyId } : {}),
              ...(dto.personnelCode !== undefined
                ? { personnelCode: dto.personnelCode.trim() }
                : {}),
            },
          });
        return this.read(tx, id);
      });
    } catch (error) {
      return this.translate(error);
    }
  }

  async remove(id: string): Promise<void> {
    await this.mutate(async (tx) => {
      await tx.$queryRaw`SELECT id FROM personnel_profiles WHERE id=${id}::uuid FOR UPDATE`;
      await this.read(tx, id);
      await tx.personnelProfile.update({
        where: { id, deletedAt: null },
        data: { deletedAt: new Date() },
      });
    });
  }

  private mutate<T>(work: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.base.$transaction(work, {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      maxWait: 10000,
      timeout: 15000,
    });
  }
  private async assertCompany(tx: Prisma.TransactionClient, id: string, active = false) {
    await tx.$queryRaw`SELECT id FROM companies WHERE id=${id}::uuid FOR SHARE`;
    if (
      !(await tx.company.findUnique({
        where: { id, deletedAt: null, ...(active ? { status: true } : {}) },
        select: { id: true },
      }))
    )
      throw new BadRequestException({
        code: 'BAD_REQUEST',
        message: 'شرکت معتبر و حذف‌نشده لازم است',
      });
  }
  private async assertReferences(tx: Prisma.TransactionClient, dto: PersonnelOptionalDto) {
    // Same lock namespace/order as reference mutations. No arbitrary SQL identifiers.
    for (const model of REFERENCES) {
      const id = dto[`${model}Id`];
      if (id == null) continue;
      await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(1768124021::int, ${REFERENCE_RESOURCES[model].lock}::int)`;
      const delegate = tx[model] as Prisma.TransactionClient['city'];
      if (
        !(await delegate.findUnique({
          where: { id, status: true, deletedAt: null },
          select: { id: true },
        }))
      )
        throw new BadRequestException({
          code: 'BAD_REQUEST',
          message: `مرجع ${model} باید فعال و حذف‌نشده باشد`,
        });
    }
  }
  private optionalData(dto: PersonnelOptionalDto) {
    return {
      ...(dto.cityId !== undefined ? { cityId: dto.cityId } : {}),
      ...(dto.unitId !== undefined ? { unitId: dto.unitId } : {}),
      ...(dto.positionId !== undefined ? { positionId: dto.positionId } : {}),
      ...(dto.fieldId !== undefined ? { fieldId: dto.fieldId } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
      ...(dto.organizationalStatus !== undefined
        ? { organizationalStatus: dto.organizationalStatus }
        : {}),
    };
  }
  private where(query: PersonnelAllQueryDto): Prisma.PersonnelProfileWhereInput {
    const contains = (value: string) => ({ contains: value.trim(), mode: 'insensitive' as const });
    return {
      ...VISIBLE,
      person: {
        deletedAt: null,
        ...(query.nationalCode !== undefined ? { nationalCode: contains(query.nationalCode) } : {}),
        ...(query.firstName !== undefined ? { firstName: contains(query.firstName) } : {}),
        ...(query.lastName !== undefined ? { lastName: contains(query.lastName) } : {}),
      },
      ...(query.personId !== undefined ? { personId: query.personId } : {}),
      ...(query.companyId !== undefined ? { companyId: query.companyId } : {}),
      ...(query.personnelCode !== undefined
        ? { personnelCode: contains(query.personnelCode) }
        : {}),
      ...this.optionalData(query),
      ...(query.search
        ? {
            OR: [
              { personnelCode: contains(query.search) },
              { person: { nationalCode: contains(query.search) } },
              { person: { firstName: contains(query.search) } },
              { person: { lastName: contains(query.search) } },
            ],
          }
        : {}),
    };
  }
  private order(query: PersonnelAllQueryDto): Prisma.PersonnelProfileOrderByWithRelationInput[] {
    const direction = query.sortOrder ?? 'desc';
    switch (query.sortBy) {
      case 'firstName':
        return [{ person: { firstName: direction } }, { id: 'asc' }];
      case 'lastName':
        return [{ person: { lastName: direction } }, { id: 'asc' }];
      case 'nationalCode':
        return [{ person: { nationalCode: direction } }, { id: 'asc' }];
      case 'personnelCode':
        return [{ personnelCode: direction }, { id: 'asc' }];
      case 'updatedAt':
        return [{ updatedAt: direction }, { id: 'asc' }];
      default:
        return [{ createdAt: direction }, { id: 'asc' }];
    }
  }
  private async read(tx: Prisma.TransactionClient, id: string): Promise<PersonnelResponseDto> {
    const row = await tx.personnelProfile.findUnique({ where: { id, ...VISIBLE }, select: SELECT });
    if (!row) throw new NotFoundException({ code: 'NOT_FOUND', message: 'پرونده پرسنلی یافت نشد' });
    return this.response(row);
  }
  private response(row: Row): PersonnelResponseDto {
    const reference = (value: Row[ReferenceModel]) =>
      value && !value.deletedAt ? { id: value.id, name: value.name } : null;
    return {
      ...row,
      person: personResponse(row.person),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      city: reference(row.city),
      unit: reference(row.unit),
      position: reference(row.position),
      field: reference(row.field),
    };
  }
  private translate(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002' &&
      /phone|national_code|nationalCode/.test(JSON.stringify(error.meta ?? {}))
    )
      return translateIdentityError(error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'کد پرسنلی در این شرکت قبلاً ثبت شده است',
      });
    return translateIdentityError(error);
  }
}
