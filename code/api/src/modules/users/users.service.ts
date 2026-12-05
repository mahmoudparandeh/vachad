import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import { maskNationalCode, maskPhone } from '@common/utils/mask';
import { normalizeNationalCode } from '@common/utils/national-code';
import { normalizeIranianPhone } from '@common/utils/phone';
import {
  PersonService,
  identityConflict,
  translateIdentityError,
} from '@modules/persons/person.service';
import { buildPaginationMeta, normalizePagination } from '@common/utils/pagination';
import { toLatinDigits } from '@common/utils/digits';
import type {
  UserGetPayload,
  UserOrderByWithRelationInput,
  UserWhereInput,
} from '@/generated/prisma/models';
import { FileVisibility, UserStatus } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';
import { lockUser, revokeUserAccess, type AuthTransaction } from '@modules/auth/auth-transaction';
import { FilesService } from '@modules/files/files.service';
import type { ChangeUserStatusDto } from './dto/change-user-status.dto';
import type { CreateUserDto } from './dto/create-user.dto';
import type { ListUsersQueryDto } from './dto/list-users-query.dto';
import type { UpdateUserDto } from './dto/update-user.dto';
import type { UserListResponseDto, UserResponseDto } from './dto/user-response.dto';
import { PermissionResolver } from '@modules/rbac/permission-resolver.service';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { PERMISSIONS } from '@common/constants/rbac.constants';

const USER_INCLUDE = { role: true, avatarFile: true, person: true } as const;
type UserWithRelations = UserGetPayload<{ include: typeof USER_INCLUDE }>;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly filesService: FilesService,
    private readonly permissions: PermissionResolver,
    private readonly persons: PersonService,
  ) {}

  async assertMayManage(actor: AuthenticatedUser, userId?: string, assignedRoleId?: string) {
    const grants = await this.permissions.getPermissionSlugs(actor.roleId);
    if (grants.has(PERMISSIONS.PERMISSIONS_ASSIGN)) return;
    // Raw lookup is necessary for restore; it never exposes the deleted user.
    const target = userId
      ? await this.prisma.base.user.findUnique({ where: { id: userId }, select: { roleId: true } })
      : null;
    const roleIds = [target?.roleId, assignedRoleId].filter(
      (id): id is string => typeof id === 'string',
    );
    for (const roleId of roleIds) {
      const required = await this.permissions.getPermissionSlugs(roleId);
      if ([...required].some((permission) => !grants.has(permission)))
        throw new ForbiddenException({
          code: ERROR_CODES.FORBIDDEN,
          message: MESSAGES.PERMISSION_DENIED,
        });
    }
  }

  async create(dto: CreateUserDto, avatar?: Express.Multer.File): Promise<UserResponseDto> {
    const nationalCode = normalizeNationalCode(dto.nationalCode);
    const phone = normalizeIranianPhone(dto.phone);
    this.assertAvatar(avatar);
    const avatarFile = avatar
      ? await this.filesService.persist(avatar, null, FileVisibility.PRIVATE)
      : null;
    try {
      const user = await this.prisma.base.$transaction(async (tx) => {
        await this.ensureRoleExists(tx, dto.roleId);
        const person = await this.persons.findOrCreateIn(tx, {
          firstName: dto.firstName,
          lastName: dto.lastName,
          nationalCode,
          phone,
        });
        if (await tx.user.findUnique({ where: { personId: person.id }, select: { id: true } }))
          throw identityConflict('Admin account already exists or is reserved');
        const created = await tx.user.create({
          data: {
            personId: person.id,
            password: null,
            status: dto.status ?? UserStatus.ACTIVE,
            roleId: dto.roleId,
            avatarFileId: avatarFile?.id ?? null,
          },
          include: USER_INCLUDE,
        });
        if (avatarFile)
          await tx.file.update({ where: { id: avatarFile.id }, data: { ownerId: created.id } });
        return created;
      });
      return this.toResponse(user);
    } catch (error) {
      if (avatarFile) await this.filesService.compensateUpload(avatarFile.id);
      return translateIdentityError(error);
    }
  }

  async createForPerson(
    personId: string,
    roleId: string,
    status: UserStatus = UserStatus.ACTIVE,
  ): Promise<UserResponseDto> {
    try {
      const user = await this.prisma.base.$transaction(async (tx) => {
        await this.persons.requireActive(tx, personId);
        await this.ensureRoleExists(tx, roleId);
        if (await tx.user.findUnique({ where: { personId }, select: { id: true } }))
          throw identityConflict('Admin account already exists or is reserved');
        return tx.user.create({
          data: { personId, roleId, status, password: null },
          include: USER_INCLUDE,
        });
      });
      return this.toResponse(user);
    } catch (error) {
      return translateIdentityError(error);
    }
  }

  async findAll(query: ListUsersQueryDto): Promise<UserListResponseDto> {
    const pagination = normalizePagination(query);
    const where = this.buildWhere(query);
    // Deleted list modes are permission checked by UsersController before using base.
    const delegate = (
      query.deleted === 'only' || query.deleted === 'include'
        ? this.prisma.base.user
        : this.prisma.client.user
    ) as typeof this.prisma.base.user;
    const [total, users] = await Promise.all([
      delegate.count({ where }),
      delegate.findMany({
        where,
        include: USER_INCLUDE,
        orderBy: this.buildOrderBy(query.sortBy, query.sortOrder),
        skip: pagination.skip,
        take: pagination.take,
      }),
    ]);
    return {
      items: users.map((user) => this.toResponse(user)),
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async findOne(id: string): Promise<UserResponseDto> {
    const user = await this.prisma.client.user.findUnique({
      where: { id, person: { deletedAt: null } },
      include: USER_INCLUDE,
    });
    if (!user) throw this.userNotFound();
    return this.toResponse(user);
  }

  async update(
    id: string,
    dto: UpdateUserDto,
    avatar?: Express.Multer.File,
  ): Promise<UserResponseDto> {
    if (avatar && dto.removeAvatar) throw this.badRequest(MESSAGES.BAD_REQUEST);
    this.assertAvatar(avatar);
    const avatarFile = avatar
      ? await this.filesService.persist(avatar, id, FileVisibility.PRIVATE)
      : null;
    try {
      const user = await this.prisma.base.$transaction(async (tx) => {
        await lockUser(tx, id);
        const existing = await tx.user.findUnique({
          where: { id, deletedAt: null },
          include: { person: true },
        });
        if (!existing) throw this.userNotFound();
        if (dto.roleId !== undefined) await this.ensureRoleExists(tx, dto.roleId);
        const nationalCode =
          dto.nationalCode === undefined ? undefined : normalizeNationalCode(dto.nationalCode);
        const phone = dto.phone === undefined ? undefined : normalizeIranianPhone(dto.phone);
        if (!existing.personId || !existing.person || existing.person.deletedAt)
          throw this.userNotFound();
        await this.persons.updateIn(tx, existing.personId, {
          ...(dto.firstName !== undefined ? { firstName: dto.firstName } : {}),
          ...(dto.lastName !== undefined ? { lastName: dto.lastName } : {}),
          ...(nationalCode !== undefined ? { nationalCode } : {}),
          ...(phone !== undefined ? { phone } : {}),
        });
        if ((avatarFile || dto.removeAvatar) && existing.avatarFileId)
          await tx.file.updateMany({
            where: { id: existing.avatarFileId, deletedAt: null },
            data: { deletedAt: new Date() },
          });
        const updated = await tx.user.update({
          where: { id, deletedAt: null },
          data: {
            ...(dto.roleId !== undefined ? { roleId: dto.roleId } : {}),
            ...(avatarFile
              ? { avatarFileId: avatarFile.id }
              : dto.removeAvatar
                ? { avatarFileId: null }
                : {}),
          },
          include: USER_INCLUDE,
        });
        if (phone !== undefined || nationalCode !== undefined) await revokeUserAccess(tx, id);
        return updated;
      });
      return this.toResponse(user);
    } catch (error) {
      if (avatarFile) await this.filesService.compensateUpload(avatarFile.id);
      return translateIdentityError(error);
    }
  }

  async changeStatus(id: string, dto: ChangeUserStatusDto): Promise<UserResponseDto> {
    const user = await this.prisma.base.$transaction(async (tx) => {
      await lockUser(tx, id);
      const existing = await tx.user.findUnique({
        where: { id, deletedAt: null },
        include: { person: true },
      });
      if (!existing) throw this.userNotFound();
      if (existing.status === dto.status) throw this.badRequest(MESSAGES.USER_STATUS_UNCHANGED);
      if (dto.status === UserStatus.ACTIVE && (!existing.person || existing.person.deletedAt))
        throw this.badRequest('An active linked Person is required');
      const updated = await tx.user.update({
        where: { id, deletedAt: null },
        data: { status: dto.status },
        include: USER_INCLUDE,
      });
      if (dto.status === UserStatus.INACTIVE) await revokeUserAccess(tx, id);
      return updated;
    });
    return this.toResponse(user);
  }

  async remove(id: string): Promise<void> {
    await this.prisma.base.$transaction(async (tx) => {
      await lockUser(tx, id);
      const updated = await tx.user.updateMany({
        where: { id, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      if (updated.count !== 1) throw this.userNotFound();
      await revokeUserAccess(tx, id);
      // Avatar records and bytes are intentionally preserved.
    });
  }

  async restore(id: string): Promise<UserResponseDto> {
    const restored = await this.prisma.base.$transaction(async (tx) => {
      await lockUser(tx, id);
      const user = await tx.user.findUnique({ where: { id }, include: USER_INCLUDE });
      if (!user) throw this.userNotFound();
      if (!user.deletedAt) throw this.badRequest(MESSAGES.USER_NOT_DELETED);
      await this.ensureRoleExists(tx, user.roleId);
      if (!user.personId || !user.person) throw this.badRequest('A linked Person is required');
      // Restoring one account cannot implicitly revive a shared identity or another account.
      if (user.person.deletedAt)
        throw this.badRequest('Restore the Person explicitly before restoring this account');
      // Only the target is restored. Revoked sessions/OTPs/challenges stay revoked.
      return tx.user.update({ where: { id }, data: { deletedAt: null }, include: USER_INCLUDE });
    });
    return this.toResponse(restored);
  }

  private buildWhere(query: ListUsersQueryDto): UserWhereInput {
    const where: UserWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.roleId) where.roleId = query.roleId;
    if (query.deleted === 'only') where.deletedAt = { not: null };
    if (!query.deleted || query.deleted === 'exclude') where.person = { deletedAt: null };
    if (query.search) {
      const digits = toLatinDigits(query.search);
      where.OR = [
        { person: { firstName: { contains: query.search, mode: 'insensitive' } } },
        { person: { lastName: { contains: query.search, mode: 'insensitive' } } },
        { person: { phone: { contains: digits } } },
        { person: { nationalCode: { contains: digits } } },
      ];
    }
    return where;
  }

  private buildOrderBy(
    sortBy: ListUsersQueryDto['sortBy'],
    sortOrder: ListUsersQueryDto['sortOrder'],
  ): UserOrderByWithRelationInput {
    const allowed = ['createdAt', 'updatedAt', 'firstName', 'lastName', 'status'];
    if (sortBy === 'firstName' || sortBy === 'lastName')
      return { person: { [sortBy]: sortOrder === 'asc' ? 'asc' : 'desc' } };
    return {
      [sortBy && allowed.includes(sortBy) ? sortBy : 'createdAt']:
        sortOrder === 'asc' ? 'asc' : 'desc',
    };
  }

  private async ensureRoleExists(tx: AuthTransaction, roleId: string) {
    await tx.$queryRaw`SELECT id FROM roles WHERE id = ${roleId}::uuid FOR SHARE`;
    const role = await tx.role.findUnique({
      where: { id: roleId, deletedAt: null },
      select: { id: true },
    });
    if (!role) throw this.badRequest(MESSAGES.ROLE_NOT_FOUND);
  }

  private assertAvatar(avatar?: Express.Multer.File) {
    if (avatar && !['image/png', 'image/jpeg', 'image/webp'].includes(avatar.mimetype))
      throw this.badRequest(MESSAGES.AVATAR_IMAGE_REQUIRED);
  }

  private toResponse(user: UserWithRelations): UserResponseDto {
    const avatar = user.avatarFile;
    const person = user.person;
    if (!person) throw this.userNotFound();
    return {
      id: user.id,
      firstName: person.firstName,
      lastName: person.lastName,
      nationalCode: maskNationalCode(person.nationalCode),
      phone: person.phone ? maskPhone(person.phone) : null,
      status: user.status,
      hasPassword: user.password !== null,
      role:
        user.role && !user.role.deletedAt
          ? { id: user.role.id, name: user.role.name, slug: user.role.slug }
          : null,
      avatar:
        avatar && !avatar.deletedAt
          ? {
              id: avatar.id,
              url: this.filesService.toResponse(avatar).url,
              mimeType: avatar.mimeType,
              size: this.filesService.toResponse(avatar).size,
            }
          : null,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      deletedAt: user.deletedAt?.toISOString() ?? null,
    };
  }
  private userNotFound() {
    return new NotFoundException({ code: ERROR_CODES.NOT_FOUND, message: MESSAGES.USER_NOT_FOUND });
  }
  private badRequest(message: string) {
    return new BadRequestException({ code: ERROR_CODES.BAD_REQUEST, message });
  }
}
