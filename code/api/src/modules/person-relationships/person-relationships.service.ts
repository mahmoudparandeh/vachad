import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { PersonService, translateIdentityError } from '@modules/persons/person.service';
import { normalizePagination, buildPaginationMeta } from '@common/utils/pagination';
import type { Prisma } from '@/generated/prisma/client';

const ACTIVE_PERSONNEL = {
  // Organizational approval is independent and does not control dependent eligibility.
  some: { deletedAt: null, status: 'APPROVED', company: { deletedAt: null, status: true } },
} as const;
@Injectable()
export class PersonRelationshipsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly persons: PersonService,
  ) {}
  async create(input: {
    personId: string;
    relatedPersonId: string;
    type: string;
    relationship?: string | null;
  }) {
    if (
      input.personId === input.relatedPersonId ||
      !input.type?.trim() ||
      input.type.length > 50 ||
      (input.relationship?.length ?? 0) > 120
    )
      throw new BadRequestException({
        code: 'BAD_REQUEST',
        message: 'Invalid person relationship',
      });
    try {
      return await this.prisma.base.$transaction(async (tx) => {
        for (const id of [input.personId, input.relatedPersonId].sort())
          await this.persons.requireActive(tx, id);
        if (
          input.type === 'DEPENDENT_OF' &&
          !(await tx.person.findFirst({
            where: {
              id: input.relatedPersonId,
              deletedAt: null,
              personnelProfiles: ACTIVE_PERSONNEL,
            },
            select: { id: true },
          }))
        )
          throw new BadRequestException({
            code: 'BAD_REQUEST',
            message: 'DEPENDENT_OF must point to an active employee',
          });
        return tx.personRelationship.create({ data: input });
      });
    } catch (error) {
      return translateIdentityError(error);
    }
  }
  async dependents(employeePersonId: string, query: { page?: number; limit?: number } = {}) {
    const pagination = normalizePagination(query);
    const where: Prisma.PersonRelationshipWhereInput = {
      relatedPersonId: employeePersonId,
      type: 'DEPENDENT_OF',
      deletedAt: null,
      person: { deletedAt: null },
      relatedPerson: { deletedAt: null, personnelProfiles: ACTIVE_PERSONNEL },
    };
    return this.prisma.base.$transaction(
      async (tx) => {
        const total = await tx.personRelationship.count({ where });
        const items = await tx.personRelationship.findMany({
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
