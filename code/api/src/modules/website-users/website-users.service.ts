import { BadRequestException, Injectable } from '@nestjs/common';
import { UserStatus } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';
import {
  PersonService,
  identityConflict,
  translateIdentityError,
} from '@modules/persons/person.service';

@Injectable()
export class WebsiteUsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly persons: PersonService,
  ) {}
  async createForPerson(personId: string, options: { status?: UserStatus } = {}) {
    if (
      Object.keys(options).some((key) => key !== 'status') ||
      (options.status !== undefined && !Object.values(UserStatus).includes(options.status))
    )
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Website accounts accept only status',
      });
    try {
      return await this.prisma.base.$transaction(async (tx) => {
        await this.persons.requireActive(tx, personId);
        if (await tx.websiteUser.findUnique({ where: { personId } }))
          throw identityConflict('Website account already exists or is reserved');
        const account = await tx.websiteUser.create({
          data: { personId, status: options.status ?? UserStatus.ACTIVE },
        });
        return {
          id: account.id,
          personId: account.personId,
          status: account.status,
          hasPassword: false,
        };
      });
    } catch (error) {
      return translateIdentityError(error);
    }
  }
}
