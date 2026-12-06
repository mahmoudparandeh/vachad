import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import { buildPaginationMeta, normalizePagination } from '@common/utils/pagination';
import { Prisma } from '@/generated/prisma/client';
import type { PrismaService } from '@/prisma/prisma.service';
import type { CreateReferenceDto, UpdateReferenceDto } from './dto/reference-write.dto';
import type { ReferenceFiltersDto, ReferenceListQueryDto } from './dto/reference-query.dto';
import type { ReferenceResponseDto } from './dto/reference-response.dto';
import { normalizeReferenceName, referenceForest } from './reference.utils';

export const REFERENCE_RESOURCES = {
  city: { table: 'cities', lock: 1 },
  unit: { table: 'units', lock: 2 },
  position: { table: 'positions', lock: 3 },
  field: { table: 'fields', lock: 4 },
} as const;
export type ReferenceModel = keyof typeof REFERENCE_RESOURCES;

const SELECT = {
  id: true,
  name: true,
  parentId: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const;
type Row = Prisma.CityGetPayload<{ select: typeof SELECT }>;
type Delegate = Prisma.TransactionClient['city'];

/** Shared tree invariants only; each feature owns its module, routes and service. */
export abstract class ReferenceService {
  protected constructor(
    protected readonly prisma: PrismaService,
    private readonly model: ReferenceModel,
  ) {}

  private delegate(tx: Prisma.TransactionClient): Delegate {
    // All four independent tables have the same scalar contract. No relation
    // includes or nested writes are permitted in this implementation.
    return tx[this.model] as Delegate;
  }

  private mutate<T>(work: (tx: Prisma.TransactionClient, delegate: Delegate) => Promise<T>) {
    return this.prisma.base
      .$transaction(
        async (tx) => {
          // One exclusive transaction lock per resource, before ALL reads. With
          // ReadCommitted the following statements see the previous holder's commit.
          // Covers create/update/delete, not just reparent, preserving status/delete
          // invariants against concurrent creates or moves. Resources do not block one another.
          await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(1768124021::int, ${REFERENCE_RESOURCES[this.model].lock}::int)`;
          return work(tx, this.delegate(tx));
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
          maxWait: 10000,
          timeout: 15000,
        },
      )
      .catch((error: unknown) => {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
          throw this.conflict(MESSAGES.REFERENCE_NAME_EXISTS);
        throw error;
      });
  }

  async create(dto: CreateReferenceDto): Promise<ReferenceResponseDto> {
    return this.mutate(async (tx, delegate) => {
      const parentId = dto.parentId ?? null;
      const status = dto.status ?? true;
      await this.assertParent(tx, delegate, parentId, status);
      const row = await delegate.create({
        data: { name: normalizeReferenceName(dto.name), parentId, status },
        select: SELECT,
      });
      return this.response(row);
    });
  }

  async findOne(id: string): Promise<ReferenceResponseDto> {
    const row = await this.delegate(this.prisma.base).findUnique({
      where: { id, deletedAt: null },
      select: SELECT,
    });
    if (!row) throw this.notFound();
    return this.response(row);
  }

  async update(id: string, dto: UpdateReferenceDto): Promise<ReferenceResponseDto> {
    return this.mutate(async (tx, delegate) => {
      const existing = await delegate.findUnique({
        where: { id, deletedAt: null },
        select: SELECT,
      });
      if (!existing) throw this.notFound();
      const parentId = dto.parentId === undefined ? existing.parentId : dto.parentId;
      const status = dto.status ?? existing.status;
      await this.assertParent(tx, delegate, parentId, status, id);
      if (
        !status &&
        (await delegate.count({ where: { parentId: id, status: true, deletedAt: null } }))
      )
        throw this.conflict(MESSAGES.REFERENCE_HAS_ACTIVE_CHILDREN);
      const row = await delegate.update({
        where: { id, deletedAt: null },
        data: {
          ...(dto.name !== undefined ? { name: normalizeReferenceName(dto.name) } : {}),
          parentId,
          status,
        },
        select: SELECT,
      });
      return this.response(row);
    });
  }

  async remove(id: string): Promise<void> {
    await this.mutate(async (tx, delegate) => {
      if (!(await delegate.findUnique({ where: { id, deletedAt: null }, select: { id: true } })))
        throw this.notFound();
      if (await delegate.count({ where: { parentId: id, deletedAt: null } }))
        throw this.conflict(MESSAGES.REFERENCE_HAS_CHILDREN);
      if (await tx.personnelProfile.count({ where: { [`${this.model}Id`]: id, deletedAt: null } }))
        throw this.conflict('این مرجع در پرونده پرسنلی استفاده شده است');
      if (
        this.model === 'city' &&
        (await tx.personnelCompanion.count({ where: { cityId: id, deletedAt: null } }))
      )
        throw this.conflict('این شهر برای همراه پرسنلی استفاده شده است');
      await delegate.update({ where: { id, deletedAt: null }, data: { deletedAt: new Date() } });
    });
  }

  protected async readPage(query: ReferenceListQueryDto) {
    const pagination = normalizePagination(query);
    // Explicit filters are mandatory on base; repeatable snapshot keeps count
    // consistent with the page even if another transaction changes the tree.
    return this.prisma.base.$transaction(
      async (tx) => {
        const delegate = this.delegate(tx);
        const where = this.where(query);
        const total = await delegate.count({ where });
        const rows = await delegate.findMany({
          where,
          select: SELECT,
          orderBy: this.order(query),
          skip: pagination.skip,
          take: pagination.take,
        });
        return { items: this.items(rows, query), meta: buildPaginationMeta(total, pagination) };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  protected async readAll(query: ReferenceFiltersDto) {
    // No normalizePagination, skip or take here, regardless of tree mode.
    const rows = await this.delegate(this.prisma.base).findMany({
      where: this.where(query),
      select: SELECT,
      orderBy: this.order(query),
    });
    return { items: this.items(rows, query) };
  }

  private where(query: ReferenceFiltersDto): Prisma.CityWhereInput {
    return {
      deletedAt: null,
      ...(query.status !== undefined ? { status: query.status } : {}),
      ...(query.parentId !== undefined
        ? { parentId: query.parentId === 'null' ? null : query.parentId }
        : {}),
      ...(query.search
        ? { name: { contains: normalizeReferenceName(query.search), mode: 'insensitive' as const } }
        : {}),
    };
  }

  private order(query: ReferenceFiltersDto): Prisma.CityOrderByWithRelationInput[] {
    return [{ [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc' }, { id: 'asc' }];
  }

  private items(rows: Row[], query: ReferenceFiltersDto): ReferenceResponseDto[] {
    const items = rows.map((row) => this.response(row));
    return query.hierarchical ? referenceForest(items) : items;
  }

  private response(row: Row): ReferenceResponseDto {
    return {
      id: row.id,
      name: row.name,
      parentId: row.parentId,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private async assertParent(
    tx: Prisma.TransactionClient,
    delegate: Delegate,
    parentId: string | null,
    status: boolean,
    id?: string,
  ) {
    if (parentId === null) return;
    if (parentId === id) throw this.badRequest(MESSAGES.REFERENCE_CYCLE);
    const parent = await delegate.findUnique({
      where: { id: parentId, deletedAt: null },
      select: { status: true },
    });
    if (!parent) throw this.badRequest(MESSAGES.REFERENCE_PARENT_NOT_FOUND);
    if (status && !parent.status) throw this.conflict(MESSAGES.REFERENCE_PARENT_INACTIVE);
    if (id) {
      // Identifier is solely from the closed, source-controlled resource map;
      // every value remains bound. UNION terminates even for corrupt old cycles.
      const table = Prisma.raw(`"${REFERENCE_RESOURCES[this.model].table}"`);
      const ancestors = await tx.$queryRaw<Array<{ id: string }>>(Prisma.sql`
        WITH RECURSIVE ancestors AS (
          SELECT id, parent_id FROM ${table} WHERE id = ${parentId}::uuid AND deleted_at IS NULL
          UNION
          SELECT p.id, p.parent_id FROM ${table} p JOIN ancestors a ON p.id = a.parent_id WHERE p.deleted_at IS NULL
        ) SELECT id FROM ancestors WHERE id = ${id}::uuid LIMIT 1
      `);
      if (ancestors.length) throw this.badRequest(MESSAGES.REFERENCE_CYCLE);
    }
  }

  private notFound() {
    return new NotFoundException({
      code: ERROR_CODES.NOT_FOUND,
      message: MESSAGES.REFERENCE_NOT_FOUND,
    });
  }
  private badRequest(message: string) {
    return new BadRequestException({ code: ERROR_CODES.BAD_REQUEST, message });
  }
  private conflict(message: string) {
    return new ConflictException({ code: ERROR_CODES.CONFLICT, message });
  }
}
