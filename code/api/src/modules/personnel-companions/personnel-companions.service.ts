import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@/generated/prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { PersonService, translateIdentityError } from '@modules/persons/person.service';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { PERMISSIONS } from '@common/constants/rbac.constants';
import { buildPaginationMeta, normalizePagination } from '@common/utils/pagination';
import { REFERENCE_RESOURCES } from '@modules/reference-data/reference.service';
import type {
  CreateCompanionDto,
  UpdateCompanionDto,
  CreateUnifiedCompanionDto,
  UpdateUnifiedCompanionDto,
} from './dto/companion-write.dto';
import type {
  CompanionAllQueryDto,
  CompanionPageFiltersDto,
  CompanionQueryDto,
} from './dto/companion-query.dto';
import type { CompanionResponseDto } from './dto/companion-response.dto';

const SELECT = {
  id: true,
  parentId: true,
  personId: true,
  cityId: true,
  relationship: true,
  createdAt: true,
  updatedAt: true,
  person: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      nationalCode: true,
      phone: true,
      fatherName: true,
      gender: true,
      birthDate: true,
    },
  },
  parent: { select: { id: true, personnelCode: true, companyId: true } },
  city: { select: { id: true, name: true, deletedAt: true } },
} as const satisfies Prisma.PersonnelCompanionSelect;
type Row = Prisma.PersonnelCompanionGetPayload<{ select: typeof SELECT }>;
const VISIBLE = {
  deletedAt: null,
  person: { deletedAt: null },
  parent: { deletedAt: null },
} as const;

@Injectable()
export class PersonnelCompanionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly persons: PersonService,
  ) {}

  create(input: CreateCompanionDto | CreateUnifiedCompanionDto, actor?: AuthenticatedUser) {
    const dto = 'companion' in input ? input.companion : input;
    return this.mutate(async (tx) => {
      // Parent-before-city matches PersonnelService.update's profile-row-before-reference order.
      await this.assertParent(tx, dto.parentId, true);
      await this.assertCity(tx, dto.cityId);
      const person =
        'companion' in input
          ? await this.persons.resolveIn(tx, input.person, input.personId, actor)
          : actor
            ? await this.persons.resolveIn(tx, undefined, input.personId, actor)
            : await this.persons.requireActive(tx, input.personId);
      const row = await tx.personnelCompanion.create({
        data: {
          parentId: dto.parentId,
          personId: person.id,
          relationship: dto.relationship,
          cityId: dto.cityId ?? null,
        },
        select: SELECT,
      });
      return this.response(row);
    }).catch(translateIdentityError);
  }
  findOne(id: string) {
    return this.read(this.prisma.base, id);
  }
  async findAll(query: CompanionQueryDto) {
    const page = normalizePagination(query);
    return this.prisma.base.$transaction(
      async (tx) => {
        const where = this.where(query);
        const total = await tx.personnelCompanion.count({ where });
        const rows = await tx.personnelCompanion.findMany({
          where,
          select: SELECT,
          orderBy: this.order(query),
          skip: page.skip,
          take: page.take,
        });
        return {
          items: rows.map((row) => this.response(row)),
          meta: buildPaginationMeta(total, page),
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }
  all(query: CompanionAllQueryDto): Promise<CompanionResponseDto[]> {
    return this.prisma.base.$transaction(
      async (tx) => {
        await this.assertParent(tx, query.parentId);
        const rows = await tx.personnelCompanion.findMany({
          where: this.where(query),
          select: SELECT,
          orderBy: this.order(query),
        });
        return rows.map((row) => this.response(row));
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }
  async update(
    id: string,
    input: UpdateCompanionDto | UpdateUnifiedCompanionDto,
    actor?: AuthenticatedUser,
  ) {
    const nested = 'person' in input || 'companion' in input;
    const identity = nested ? input.person : undefined;
    const dto = nested ? (input.companion ?? {}) : (input as UpdateCompanionDto);
    if (identity !== undefined)
      await this.persons.assertPermission(actor, PERMISSIONS.PERSONS_UPDATE);
    return this.mutate(async (tx) => {
      await tx.$queryRaw`SELECT id FROM personnel_companions WHERE id=${id}::uuid FOR UPDATE`;
      const existing = await this.read(tx, id);
      await this.assertParent(tx, dto.parentId ?? existing.parentId, true);
      await this.assertCity(tx, dto.cityId);
      if (identity !== undefined) await this.persons.updateIn(tx, existing.personId, identity);
      if (Object.keys(dto).length)
        await tx.personnelCompanion.update({
          where: { id, deletedAt: null },
          data: {
            ...(dto.parentId !== undefined ? { parentId: dto.parentId } : {}),
            ...(dto.cityId !== undefined ? { cityId: dto.cityId } : {}),
            ...(dto.relationship !== undefined ? { relationship: dto.relationship } : {}),
          },
        });
      return this.read(tx, id);
    }).catch(translateIdentityError);
  }
  async remove(id: string): Promise<void> {
    await this.mutate(async (tx) => {
      await tx.$queryRaw`SELECT id FROM personnel_companions WHERE id=${id}::uuid FOR UPDATE`;
      await this.read(tx, id);
      await tx.personnelCompanion.update({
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
  private async assertParent(tx: Prisma.TransactionClient, parentId: string, lock = false) {
    if (lock)
      await tx.$queryRaw`SELECT id FROM personnel_profiles WHERE id=${parentId}::uuid FOR SHARE`;
    if (
      !(await tx.personnelProfile.findUnique({
        where: { id: parentId, deletedAt: null },
        select: { id: true },
      }))
    )
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'پرونده پرسنلی والد یافت نشد' });
  }
  private async assertCity(tx: Prisma.TransactionClient, cityId: string | null | undefined) {
    if (cityId == null) return;
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(1768124021::int, ${REFERENCE_RESOURCES.city.lock}::int)`;
    if (
      !(await tx.city.findUnique({
        where: { id: cityId, status: true, deletedAt: null },
        select: { id: true },
      }))
    )
      throw new BadRequestException({
        code: 'BAD_REQUEST',
        message: 'شهر باید فعال و حذف‌نشده باشد',
      });
  }
  private where(query: CompanionPageFiltersDto): Prisma.PersonnelCompanionWhereInput {
    const contains = (value: string) => ({ contains: value.trim(), mode: 'insensitive' as const });
    return {
      ...VISIBLE,
      ...(query.parentId !== undefined ? { parentId: query.parentId } : {}),
      ...(query.personId !== undefined ? { personId: query.personId } : {}),
      ...(query.cityId !== undefined ? { cityId: query.cityId } : {}),
      ...(query.relationship !== undefined ? { relationship: query.relationship } : {}),
      person: {
        deletedAt: null,
        ...(query.nationalCode !== undefined ? { nationalCode: contains(query.nationalCode) } : {}),
        ...(query.firstName !== undefined ? { firstName: contains(query.firstName) } : {}),
        ...(query.lastName !== undefined ? { lastName: contains(query.lastName) } : {}),
      },
      ...(query.search
        ? {
            OR: [
              { person: { nationalCode: contains(query.search) } },
              { person: { firstName: contains(query.search) } },
              { person: { lastName: contains(query.search) } },
            ],
          }
        : {}),
    };
  }
  private order(
    query: CompanionPageFiltersDto,
  ): Prisma.PersonnelCompanionOrderByWithRelationInput[] {
    const direction = query.sortOrder ?? 'desc';
    switch (query.sortBy) {
      case 'firstName':
        return [{ person: { firstName: direction } }, { id: 'asc' }];
      case 'lastName':
        return [{ person: { lastName: direction } }, { id: 'asc' }];
      case 'nationalCode':
        return [{ person: { nationalCode: direction } }, { id: 'asc' }];
      case 'relationship':
        return [{ relationship: direction }, { id: 'asc' }];
      case 'updatedAt':
        return [{ updatedAt: direction }, { id: 'asc' }];
      default:
        return [{ createdAt: direction }, { id: 'asc' }];
    }
  }
  private async read(tx: Prisma.TransactionClient, id: string): Promise<CompanionResponseDto> {
    const row = await tx.personnelCompanion.findUnique({
      where: { id, ...VISIBLE },
      select: SELECT,
    });
    if (!row) throw new NotFoundException({ code: 'NOT_FOUND', message: 'همراه پرسنلی یافت نشد' });
    return this.response(row);
  }
  private response(row: Row): CompanionResponseDto {
    return {
      ...row,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      person: {
        ...row.person,
        birthDate: row.person.birthDate?.toISOString().slice(0, 10) ?? null,
      },
      city: row.city && !row.city.deletedAt ? { id: row.city.id, name: row.city.name } : null,
    };
  }
}
