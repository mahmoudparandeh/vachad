import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import {
  PersonService,
  type PersonInput,
  translateIdentityError,
} from '@modules/persons/person.service';
import { normalizePagination, buildPaginationMeta } from '@common/utils/pagination';
import type { Prisma } from '@/generated/prisma/client';

@Injectable()
export class PersonnelService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly persons: PersonService,
  ) {}
  async create(
    input:
      | { personId: string; companyId: string; personnelCode: string }
      | { person: PersonInput; companyId: string; personnelCode: string },
  ) {
    if (!input.personnelCode?.trim() || input.personnelCode.length > 50)
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Invalid personnel code',
      });
    try {
      return await this.prisma.base.$transaction(async (tx) => {
        const person =
          'personId' in input
            ? await this.persons.requireActive(tx, input.personId)
            : await this.persons.findOrCreateIn(tx, input.person);
        await tx.$queryRaw`SELECT id FROM companies WHERE id=${input.companyId}::uuid FOR SHARE`;
        if (
          !(await tx.company.findFirst({
            where: { id: input.companyId, deletedAt: null, status: true },
            select: { id: true },
          }))
        )
          throw new BadRequestException({
            code: 'BAD_REQUEST',
            message: 'An active company is required',
          });
        return tx.personnelProfile.create({
          data: {
            personId: person.id,
            companyId: input.companyId,
            personnelCode: input.personnelCode,
          },
        });
      });
    } catch (error) {
      return translateIdentityError(error);
    }
  }
  async list(query: { personId?: string; companyId?: string; page?: number; limit?: number } = {}) {
    const pagination = normalizePagination(query);
    const where: Prisma.PersonnelProfileWhereInput = {
      deletedAt: null,
      person: { deletedAt: null },
      company: { deletedAt: null, status: true },
      ...(query.personId ? { personId: query.personId } : {}),
      ...(query.companyId ? { companyId: query.companyId } : {}),
    };
    return this.prisma.base.$transaction(
      async (tx) => {
        const total = await tx.personnelProfile.count({ where });
        const items = await tx.personnelProfile.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
          skip: pagination.skip,
          take: pagination.take,
        });
        return { items, meta: buildPaginationMeta(total, pagination) };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
}
