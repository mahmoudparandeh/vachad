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
import { PERMISSIONS, SUPER_ADMIN_ROLE_SLUG } from '@common/constants/rbac.constants';
import { requestedRoleIds } from './dto/role-assignments.dto';
import type {
  CreateUnifiedUserDto,
  UpdateUnifiedUserDto,
  UpdateUserInputDto,
} from './dto/unified-user.dto';
import type { PersonInput } from '@modules/persons/person.service';
import { personResponse } from '@modules/persons/dto/person-response.dto';

const USER_INCLUDE = {
  roles: {
    where: { deletedAt: null, role: { deletedAt: null } },
    include: { role: true },
    orderBy: { roleId: 'asc' as const },
  },
  avatarFile: true,
  person: true,
} as const;
type UserWithRelations = UserGetPayload<{ include: typeof USER_INCLUDE }>;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly filesService: FilesService,
    private readonly permissions: PermissionResolver,
    private readonly persons: PersonService,
  ) {}

  async assertMayManage(
    actor: AuthenticatedUser,
    userId?: string,
    assignedRoleIds?: string | string[],
  ) {
    const grants = await this.permissions.getPermissionSlugs(actor.roleId);
    if (grants.has(PERMISSIONS.PERMISSIONS_ASSIGN)) return;
    // Raw lookup is necessary for restore; it never exposes the deleted user.
    const target = userId
      ? await this.prisma.base.user.findUnique({
          where: { id: userId },
          select: {
            roles: {
              where: { deletedAt: null, role: { deletedAt: null } },
              select: { roleId: true },
            },
          },
        })
      : null;
    if (actor.id === userId && assignedRoleIds !== undefined)
      throw new ForbiddenException({
        code: 'SELF_ROLE_ASSIGNMENT_FORBIDDEN',
        message: 'تغییر نقش حساب خودتان با این مجوز مجاز نیست.',
      });
    const roleIds = [
      ...(target?.roles.map((link) => link.roleId) ?? []),
      ...(typeof assignedRoleIds === 'string' ? [assignedRoleIds] : (assignedRoleIds ?? [])),
    ];
    for (const roleId of roleIds) {
      const required = await this.permissions.getPermissionSlugs(roleId);
      if ([...required].some((permission) => !grants.has(permission)))
        throw new ForbiddenException({
          code: ERROR_CODES.FORBIDDEN,
          message: MESSAGES.PERMISSION_DENIED,
        });
    }
  }

  async create(
    input: CreateUserDto | CreateUnifiedUserDto,
    avatar?: Express.Multer.File,
    actor?: AuthenticatedUser,
  ): Promise<UserResponseDto> {
    const dto = 'user' in input ? input.user : input;
    const roleIds = requestedRoleIds(dto, true)!;
    const identity =
      'user' in input
        ? input.person
        : {
            firstName: input.firstName,
            lastName: input.lastName,
            nationalCode: normalizeNationalCode(input.nationalCode),
            phone: normalizeIranianPhone(input.phone),
          };
    if (avatar && 'avatarFileId' in dto && dto.avatarFileId)
      throw this.badRequest('فقط یک تصویر قابل ارسال است');
    this.assertAvatar(avatar);
    const avatarFile = avatar
      ? await this.filesService.persist(avatar, null, FileVisibility.PRIVATE)
      : null;
    try {
      const user = await this.prisma.base.$transaction(async (tx) => {
        for (const roleId of [...roleIds].sort()) await this.ensureRoleExists(tx, roleId);
        const person =
          actor || 'user' in input
            ? await this.persons.resolveIn(
                tx,
                identity,
                'personId' in input ? input.personId : undefined,
                actor,
              )
            : await this.persons.findOrCreateIn(tx, identity);
        if (await tx.user.findUnique({ where: { personId: person.id }, select: { id: true } }))
          throw identityConflict('حساب مدیر این شخص قبلاً ثبت شده یا رزرو است');
        const selectedAvatarId = 'avatarFileId' in dto ? dto.avatarFileId : undefined;
        if (selectedAvatarId) await this.assertAvatarFile(tx, selectedAvatarId, actor);
        const created = await tx.user.create({
          data: {
            personId: person.id,
            password: null,
            status: dto.status ?? UserStatus.ACTIVE,
            roles: { create: roleIds.map((roleId) => ({ roleId })) },
            avatarFileId: avatarFile?.id ?? selectedAvatarId ?? null,
          },
          include: USER_INCLUDE,
        });
        if (avatarFile)
          await tx.file.update({ where: { id: avatarFile.id }, data: { ownerId: created.id } });
        if (selectedAvatarId)
          await tx.file.update({ where: { id: selectedAvatarId }, data: { ownerId: created.id } });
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
          data: { personId, roles: { create: { roleId } }, status, password: null },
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
    input: UpdateUserDto | UpdateUnifiedUserDto,
    avatar?: Express.Multer.File,
    actor?: AuthenticatedUser,
  ): Promise<UserResponseDto> {
    const nested = 'person' in input || 'user' in input;
    const dto: UpdateUserDto & UpdateUserInputDto = nested
      ? (input.user ?? {})
      : (input as UpdateUserDto);
    const legacy = input as UpdateUserDto;
    const roleIds = requestedRoleIds(dto);
    const identity: Partial<PersonInput> | undefined = nested
      ? input.person
      : Object.fromEntries(
          Object.entries({
            firstName: legacy.firstName,
            lastName: legacy.lastName,
            nationalCode: legacy.nationalCode,
            phone: legacy.phone,
          }).filter(([, v]) => v !== undefined),
        );
    if (identity !== undefined && (nested || Object.keys(identity).length))
      await this.persons.assertPermission(actor, PERMISSIONS.PERSONS_UPDATE);
    if (dto.status !== undefined)
      await this.persons.assertPermission(actor, PERMISSIONS.USERS_CHANGE_STATUS);
    if ((avatar && dto.avatarFileId) || (dto.removeAvatar && dto.avatarFileId))
      throw this.badRequest('فقط یک تغییر تصویر قابل ارسال است');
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
        if (dto.status !== undefined && dto.status === existing.status)
          throw this.badRequest(MESSAGES.USER_STATUS_UNCHANGED);
        if (roleIds !== undefined) {
          for (const roleId of [...roleIds].sort()) await this.ensureRoleExists(tx, roleId);
          await this.assertLastSuperAdmin(tx, id, roleIds, dto.status);
          await this.reconcileRoles(tx, id, roleIds);
        } else if (dto.status === UserStatus.INACTIVE)
          await this.assertLastSuperAdmin(tx, id, undefined, dto.status);
        if (!existing.personId || !existing.person || existing.person.deletedAt)
          throw this.userNotFound();
        if (identity !== undefined && Object.keys(identity).length)
          await this.persons.updateIn(tx, existing.personId, identity);
        if (dto.avatarFileId && dto.avatarFileId !== existing.avatarFileId)
          await this.assertAvatarFile(tx, dto.avatarFileId, actor);
        if (
          (avatarFile ||
            dto.removeAvatar ||
            (dto.avatarFileId !== undefined && dto.avatarFileId !== existing.avatarFileId)) &&
          existing.avatarFileId
        )
          await tx.file.updateMany({
            where: { id: existing.avatarFileId, deletedAt: null },
            data: { deletedAt: new Date() },
          });
        const data = {
          ...(dto.status !== undefined ? { status: dto.status } : {}),
          ...(avatarFile
            ? { avatarFileId: avatarFile.id }
            : dto.removeAvatar
              ? { avatarFileId: null }
              : dto.avatarFileId !== undefined
                ? { avatarFileId: dto.avatarFileId }
                : {}),
        };
        if (dto.avatarFileId && dto.avatarFileId !== existing.avatarFileId)
          await tx.file.update({ where: { id: dto.avatarFileId }, data: { ownerId: id } });
        const updated = Object.keys(data).length
          ? await tx.user.update({
              where: { id, deletedAt: null },
              data,
              include: USER_INCLUDE,
            })
          : await tx.user.findUniqueOrThrow({ where: { id }, include: USER_INCLUDE });
        if (dto.status === UserStatus.INACTIVE && existing.status !== UserStatus.INACTIVE)
          await revokeUserAccess(tx, id);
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
      if (dto.status === UserStatus.INACTIVE)
        await this.assertLastSuperAdmin(tx, id, undefined, dto.status);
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
      await this.assertLastSuperAdmin(tx, id, [], UserStatus.INACTIVE);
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
      for (const link of user.roles) await this.ensureRoleExists(tx, link.roleId);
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
    if (query.roleId)
      where.roles = { some: { roleId: query.roleId, deletedAt: null, role: { deletedAt: null } } };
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

  private async assertAvatarFile(tx: AuthTransaction, id: string, actor?: AuthenticatedUser) {
    await tx.$queryRaw`SELECT id FROM files WHERE id=${id}::uuid FOR UPDATE`;
    const file = await tx.file.findUnique({
      where: { id, deletedAt: null },
      include: { avatarOf: { select: { id: true } } },
    });
    if (
      !actor ||
      !file ||
      file.ownerId !== actor.id ||
      file.avatarOf ||
      !['image/png', 'image/jpeg', 'image/webp'].includes(file.mimeType)
    )
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'فایل تصویر فعال باید متعلق به درخواست‌کننده و آزاد باشد',
      });
  }

  private toResponse(user: UserWithRelations): UserResponseDto {
    const avatar = user.avatarFile;
    const person = user.person;
    if (!person) throw this.userNotFound();
    return {
      id: user.id,
      person: personResponse(person),
      firstName: person.firstName,
      lastName: person.lastName,
      nationalCode: maskNationalCode(person.nationalCode),
      phone: person.phone ? maskPhone(person.phone) : null,
      status: user.status,
      hasPassword: user.password !== null,
      roles: user.roles
        .filter((link) => !link.deletedAt && !link.role.deletedAt)
        .map(({ role }) => ({ id: role.id, name: role.name, slug: role.slug })),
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
  private async reconcileRoles(tx: AuthTransaction, userId: string, roleIds: string[]) {
    const links = await tx.userRole.findMany({ where: { userId } });
    await tx.userRole.updateMany({
      where: { userId, roleId: { notIn: roleIds }, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    for (const roleId of roleIds) {
      const existing = links.find((link) => link.roleId === roleId);
      if (!existing) await tx.userRole.create({ data: { userId, roleId } });
      else if (existing.deletedAt)
        await tx.userRole.update({ where: { id: existing.id }, data: { deletedAt: null } });
    }
  }
  private async assertLastSuperAdmin(
    tx: AuthTransaction,
    userId: string,
    nextRoles?: string[],
    nextStatus?: UserStatus,
  ) {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(724631207)::text`;
    const current = await tx.userRole.findFirst({
      where: {
        userId,
        deletedAt: null,
        role: { slug: SUPER_ADMIN_ROLE_SLUG, deletedAt: null, status: true },
        user: { deletedAt: null, status: UserStatus.ACTIVE, person: { deletedAt: null } },
      },
      select: { roleId: true },
    });
    if (
      !current ||
      (nextStatus !== UserStatus.INACTIVE &&
        (nextRoles === undefined || nextRoles.includes(current.roleId)))
    )
      return;
    const others = await tx.userRole.count({
      where: {
        roleId: current.roleId,
        userId: { not: userId },
        deletedAt: null,
        role: { deletedAt: null, status: true },
        user: { status: UserStatus.ACTIVE, deletedAt: null, person: { deletedAt: null } },
      },
    });
    if (!others)
      throw new ForbiddenException({
        code: 'LAST_ACTIVE_SUPER_ADMIN',
        message: 'حذف یا غیرفعال‌کردن آخرین مدیر کل فعال مجاز نیست.',
      });
  }
  private badRequest(message: string) {
    return new BadRequestException({ code: ERROR_CODES.BAD_REQUEST, message });
  }
}
