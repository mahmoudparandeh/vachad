import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, CompanyType } from '@/generated/prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import { buildPaginationMeta, normalizePagination } from '@common/utils/pagination';
import { normalizeIranianPhone } from '@common/utils/phone';
import { normalizeReferenceName } from '@modules/reference-data/reference.utils';
import type { CreateCompanyDto, UpdateCompanyDto } from './dto/company-write.dto';
import type { CompanyAllQueryDto, CompanyQueryDto } from './dto/company-query.dto';
import type {
  CompanyBasicDto,
  CompanyResponseDto,
  CompanyTypeBasedDto,
} from './dto/company-response.dto';
import { lockCompanies } from './company-transaction';

const BASIC = {
  id: true,
  name: true,
  type: true,
  parentId: true,
  phone: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
} as const;
// Use only the identity subset already exposed by UserResponseDto. No credential/PII fetch.
const SELECT = {
  ...BASIC,
  parent: { select: BASIC },
  representatives: {
    where: { deletedAt: null, user: { deletedAt: null, person: { deletedAt: null } } },
    select: {
      user: {
        select: {
          id: true,
          person: { select: { firstName: true, lastName: true, deletedAt: true } },
        },
      },
    },
    orderBy: { userId: 'asc' },
  },
} as const satisfies Prisma.CompanySelect;
type Row = Prisma.CompanyGetPayload<{ select: typeof SELECT }>;
type BasicRow = Prisma.CompanyGetPayload<{ select: typeof BASIC }>;

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  private mutate<T>(work: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.base.$transaction(
      async (tx) => {
        // Same lock namespace as reference trees, distinct resource. Acquire before reads.
        await lockCompanies(tx);
        return work(tx);
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
        maxWait: 10000,
        timeout: 15000,
      },
    );
  }

  async create(dto: CreateCompanyDto): Promise<CompanyResponseDto> {
    return this.mutate(async (tx) => {
      const parentId = dto.parentId ?? null;
      await this.assertParent(tx, dto.type, parentId);
      const representatives = dto.representatives ?? [];
      await this.assertUsers(tx, representatives);
      const company = await tx.company.create({
        data: {
          name: normalizeReferenceName(dto.name),
          type: dto.type,
          parentId,
          phone: dto.phone == null ? null : normalizeIranianPhone(dto.phone),
          status: dto.status ?? true,
        },
      });
      await this.assign(tx, company.id, representatives);
      return this.read(tx, company.id);
    });
  }

  async update(id: string, dto: UpdateCompanyDto): Promise<CompanyResponseDto> {
    return this.mutate(async (tx) => {
      const existing = await tx.company.findUnique({
        where: { id, deletedAt: null },
        select: BASIC,
      });
      if (!existing) throw this.notFound();
      const type = dto.type ?? existing.type;
      const parentId = dto.parentId === undefined ? existing.parentId : dto.parentId;
      await this.assertParent(tx, type, parentId, id);
      if (dto.representatives !== undefined) await this.assertUsers(tx, dto.representatives);
      await tx.company.update({
        where: { id, deletedAt: null },
        data: {
          ...(dto.name !== undefined ? { name: normalizeReferenceName(dto.name) } : {}),
          type,
          parentId,
          ...(dto.status !== undefined ? { status: dto.status } : {}),
          ...(dto.phone !== undefined
            ? { phone: dto.phone === null ? null : normalizeIranianPhone(dto.phone) }
            : {}),
        },
      });
      if (dto.representatives !== undefined) await this.assign(tx, id, dto.representatives);
      return this.read(tx, id);
    });
  }

  async remove(id: string): Promise<void> {
    await this.mutate(async (tx) => {
      if (!(await tx.company.findUnique({ where: { id, deletedAt: null }, select: { id: true } })))
        throw this.notFound();
      if (await tx.company.count({ where: { parentId: id, deletedAt: null } }))
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message: MESSAGES.COMPANY_HAS_CHILDREN,
        });
      const deletedAt = new Date();
      await tx.companyRepresentative.updateMany({
        where: { companyId: id, deletedAt: null },
        data: { deletedAt },
      });
      await tx.company.update({ where: { id, deletedAt: null }, data: { deletedAt } });
    });
  }

  findOne(id: string) {
    return this.read(this.prisma.base, id);
  }

  async findAll(query: CompanyQueryDto) {
    const pagination = normalizePagination(query);
    return this.prisma.base.$transaction(
      async (tx) => {
        const where = this.where(query);
        const total = await tx.company.count({ where });
        const rows = await tx.company.findMany({
          where,
          select: SELECT,
          orderBy: this.order(query),
          skip: pagination.skip,
          take: pagination.take,
        });
        return {
          items: rows.map((row) => this.response(row)),
          meta: buildPaginationMeta(total, pagination),
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  async all(query: CompanyAllQueryDto): Promise<CompanyResponseDto[]> {
    const rows = await this.prisma.base.company.findMany({
      where: this.where(query),
      select: SELECT,
      orderBy: this.order(query),
    });
    return rows.map((row) => this.response(row));
  }

  async typeBased(query: CompanyAllQueryDto): Promise<CompanyTypeBasedDto> {
    const groups: CompanyTypeBasedDto = { '1': [], '2': [], '3': [], '4': [] };
    const keys = { TYPE_1: '1', TYPE_2: '2', TYPE_3: '3', TYPE_4: '4' } as const;
    for (const company of await this.all(query)) groups[keys[company.type]].push(company);
    return groups;
  }

  private where(query: CompanyAllQueryDto): Prisma.CompanyWhereInput {
    return {
      deletedAt: null,
      ...(query.type !== undefined ? { type: query.type } : {}),
      ...(query.status !== undefined ? { status: query.status } : {}),
      ...(query.parentId !== undefined
        ? { parentId: query.parentId === 'null' ? null : query.parentId }
        : {}),
      ...(query.search
        ? { name: { contains: normalizeReferenceName(query.search), mode: 'insensitive' } }
        : {}),
    };
  }
  private order(query: CompanyAllQueryDto): Prisma.CompanyOrderByWithRelationInput[] {
    return [{ [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc' }, { id: 'asc' }];
  }
  private async read(tx: Prisma.TransactionClient, id: string): Promise<CompanyResponseDto> {
    const row = await tx.company.findUnique({ where: { id, deletedAt: null }, select: SELECT });
    if (!row) throw this.notFound();
    return this.response(row);
  }
  private basic(row: BasicRow): CompanyBasicDto {
    return {
      ...row,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      deletedAt: row.deletedAt?.toISOString() ?? null,
    };
  }
  private response(row: Row): CompanyResponseDto {
    // The extension is top-level only: do not expose retained deleted parent data.
    const { parent, representatives, ...basic } = row;
    return {
      ...this.basic(basic),
      parent: parent && !parent.deletedAt ? this.basic(parent) : null,
      representatives: representatives.flatMap(({ user }) =>
        user.person && !user.person.deletedAt
          ? [{ id: user.id, firstName: user.person.firstName, lastName: user.person.lastName }]
          : [],
      ),
    };
  }
  private async assertParent(
    tx: Prisma.TransactionClient,
    type: CompanyType,
    parentId: string | null,
    id?: string,
  ) {
    if ((type === CompanyType.TYPE_1) !== (parentId === null))
      throw this.badRequest(MESSAGES.COMPANY_PARENT_RULE);
    if (parentId === null) return;
    if (parentId === id) throw this.badRequest(MESSAGES.COMPANY_CYCLE);
    if (
      !(await tx.company.findUnique({
        where: { id: parentId, deletedAt: null },
        select: { id: true },
      }))
    )
      throw this.badRequest(MESSAGES.COMPANY_PARENT_NOT_FOUND);
    if (id) {
      const ancestors = await tx.$queryRaw<Array<{ id: string }>>`WITH RECURSIVE ancestors AS (
        SELECT id, parent_id FROM companies WHERE id = ${parentId}::uuid AND deleted_at IS NULL
        UNION SELECT p.id, p.parent_id FROM companies p JOIN ancestors a ON p.id = a.parent_id WHERE p.deleted_at IS NULL
      ) SELECT id FROM ancestors WHERE id = ${id}::uuid LIMIT 1`;
      if (ancestors.length) throw this.badRequest(MESSAGES.COMPANY_CYCLE);
    }
  }
  private async assertUsers(tx: Prisma.TransactionClient, ids: string[]) {
    if (!ids.length) return;
    // Share locks serialize validation with UsersService's updates/deletion, without requiring active users.
    await tx.$queryRaw(
      Prisma.sql`SELECT id FROM users WHERE id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))}) ORDER BY id FOR SHARE`,
    );
    if ((await tx.user.count({ where: { id: { in: ids }, deletedAt: null } })) !== ids.length)
      throw this.badRequest(MESSAGES.COMPANY_REPRESENTATIVE_NOT_FOUND);
  }
  private async assign(tx: Prisma.TransactionClient, companyId: string, ids: string[]) {
    await tx.companyRepresentative.updateMany({
      where: { companyId, deletedAt: null, userId: { notIn: ids } },
      data: { deletedAt: new Date() },
    });
    for (const userId of ids)
      await tx.companyRepresentative.upsert({
        where: { companyId_userId: { companyId, userId } },
        create: { companyId, userId },
        update: { deletedAt: null },
      });
  }
  private notFound() {
    return new NotFoundException({
      code: ERROR_CODES.NOT_FOUND,
      message: MESSAGES.COMPANY_NOT_FOUND,
    });
  }
  private badRequest(message: string) {
    return new BadRequestException({ code: ERROR_CODES.BAD_REQUEST, message });
  }
}
