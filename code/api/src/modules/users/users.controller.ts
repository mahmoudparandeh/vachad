import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiExtraModels,
  getSchemaPath,
} from '@nestjs/swagger';

import { PERMISSIONS } from '@common/constants/rbac.constants';
import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { PermissionResolver } from '@modules/rbac/permission-resolver.service';
import { RequirePermissions } from '@common/decorators/require-permissions.decorator';
import { ApiErrorResponseDto } from '@common/dto/api-error-response.dto';
import { MessageEnvelopeDto } from '@common/dto/success-envelope.dto';
import { ChangeUserStatusDto } from './dto/change-user-status.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserListResponseEnvelopeDto, UserResponseEnvelopeDto } from './dto/user-response.dto';
import { UsersService } from './users.service';
import { ApiErrors } from '@common/decorators/api-errors.decorator';
import { CreateUnifiedUserDto, UpdateUnifiedUserDto } from './dto/unified-user.dto';
import { validatedPersonBody } from '@modules/persons/validated-person-body.pipe';

@ApiTags('کاربران')
@ApiBearerAuth('access-token')
@Controller('admin/users')
@ApiErrors()
@ApiExtraModels(CreateUserDto, UpdateUserDto, CreateUnifiedUserDto, UpdateUnifiedUserDto)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly permissions: PermissionResolver,
  ) {}

  @Post()
  @RequirePermissions(PERMISSIONS.USERS_CREATE)
  @UseInterceptors(FileInterceptor('avatar'))
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiOperation({
    summary: 'ایجاد کاربر با هویت یکپارچه',
    description:
      'JSON به شکل {person, user} یا بدنه مسطح قدیمی و multipart قدیمی پذیرفته می‌شود. users.create همراه persons.read و برای شخص جدید persons.create لازم است. هویت موجود با کد ملی بدون تغییر استفاده می‌شود؛ حساب تکراری خطای ۴۰۹ است. رمز عبور از CRUD پذیرفته نمی‌شود؛ روند اولین رمز با OTP حفظ شده است. مجوز تخصیص نقش و مالکیت تصویر بررسی می‌شوند.',
  })
  @ApiBody({
    schema: {
      oneOf: [
        { $ref: getSchemaPath(CreateUnifiedUserDto) },
        {
          allOf: [
            { $ref: getSchemaPath(CreateUserDto) },
            { type: 'object', properties: { avatar: { type: 'string', format: 'binary' } } },
          ],
        },
      ],
    },
  })
  @ApiCreatedResponse({ type: UserResponseEnvelopeDto })
  @ApiConflictResponse({
    description: 'کد ملی یا شماره تلفن تکراری است.',
    type: ApiErrorResponseDto,
  })
  @ApiResponse({ status: 400, description: 'ورودی نامعتبر است.', type: ApiErrorResponseDto })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async create(
    @Body(validatedPersonBody(CreateUnifiedUserDto, CreateUserDto, 'user'))
    dto: CreateUserDto | CreateUnifiedUserDto,
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() avatar?: Express.Multer.File,
  ) {
    await this.usersService.assertMayManage(
      user,
      undefined,
      'user' in dto ? (dto.user.roleIds ?? dto.user.roleId) : (dto.roleIds ?? dto.roleId),
    );
    return this.usersService.create(dto, avatar, user);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.USERS_READ)
  @ApiOperation({ summary: 'فهرست، جستجو و صفحه‌بندی کاربران' })
  @ApiOkResponse({ type: UserListResponseEnvelopeDto })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async findAll(@Query() query: ListUsersQueryDto, @CurrentUser() user: AuthenticatedUser) {
    if (
      query.deleted &&
      query.deleted !== 'exclude' &&
      !(await this.permissions.hasPermission(user.roleId, PERMISSIONS.USERS_RESTORE))
    ) {
      throw new ForbiddenException({
        code: ERROR_CODES.FORBIDDEN,
        message: MESSAGES.PERMISSION_DENIED,
      });
    }
    return this.usersService.findAll(query);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.USERS_READ)
  @ApiOperation({ summary: 'جزئیات کاربر' })
  @ApiOkResponse({ type: UserResponseEnvelopeDto })
  @ApiNotFoundResponse({ description: 'کاربر یافت نشد.', type: ApiErrorResponseDto })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.findOne(id);
  }

  @Patch(':id/status')
  @RequirePermissions(PERMISSIONS.USERS_CHANGE_STATUS)
  @ApiOperation({
    summary: 'تغییر وضعیت کاربر',
    description: 'غیرفعال‌سازی نشست‌ها و توکن‌های تازه‌سازی کاربر را باطل می‌کند.',
  })
  @ApiOkResponse({ type: UserResponseEnvelopeDto })
  @ApiNotFoundResponse({ description: 'کاربر یافت نشد.', type: ApiErrorResponseDto })
  @ApiResponse({
    status: 400,
    description: 'وضعیت تغییر نکرده یا ورودی نامعتبر است.',
    type: ApiErrorResponseDto,
  })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeUserStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.usersService.assertMayManage(user, id);
    return this.usersService.changeStatus(id, dto);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.USERS_UPDATE)
  @UseInterceptors(FileInterceptor('avatar'))
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiBody({
    schema: {
      oneOf: [
        { $ref: getSchemaPath(UpdateUnifiedUserDto) },
        { $ref: getSchemaPath(UpdateUserDto) },
      ],
    },
  })
  @ApiOperation({
    summary: 'ویرایش کاربر',
    description:
      'JSON به شکل {person?, user?} یا PATCH مسطح قدیمی. ویرایش هویت، حتی در قرارداد قدیمی، مجوز اضافی persons.update لازم دارد و تنظیمات حساب‌های مرتبط را تغییر نمی‌دهد. ویرایش فقط حساب Person را تغییر نمی‌دهد. تغییر صریح user.status به users.change-status نیز نیاز دارد و غیرفعال‌سازی همان ابطال نشست موجود را اجرا می‌کند. رمز عبور و تغییر personId ممنوع است. تغییر واقعی کد ملی یا تلفن اثبات‌های OTP و چالش هر دو زمینه را باطل می‌کند؛ نشست‌ها صرفاً به علت ویرایش هویت باطل نمی‌شوند.',
  })
  @ApiOkResponse({ type: UserResponseEnvelopeDto })
  @ApiNotFoundResponse({ description: 'کاربر یافت نشد.', type: ApiErrorResponseDto })
  @ApiConflictResponse({
    description: 'کد ملی یا شماره تلفن تکراری است.',
    type: ApiErrorResponseDto,
  })
  @ApiResponse({ status: 400, description: 'ورودی نامعتبر است.', type: ApiErrorResponseDto })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(validatedPersonBody(UpdateUnifiedUserDto, UpdateUserDto, 'user'))
    dto: UpdateUserDto | UpdateUnifiedUserDto,
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() avatar?: Express.Multer.File,
  ) {
    await this.usersService.assertMayManage(
      user,
      id,
      'user' in dto
        ? (dto.user?.roleIds ?? dto.user?.roleId)
        : 'roleIds' in dto
          ? (dto.roleIds ?? dto.roleId)
          : 'roleId' in dto
            ? dto.roleId
            : undefined,
    );
    return this.usersService.update(id, dto, avatar, user);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.USERS_DELETE)
  @ApiOperation({
    summary: 'حذف نرم کاربر',
    description: 'نشست‌ها و توکن‌های تازه‌سازی کاربر باطل می‌شوند.',
  })
  @ApiOkResponse({ type: MessageEnvelopeDto })
  @ApiNotFoundResponse({ description: 'کاربر یافت نشد.', type: ApiErrorResponseDto })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    await this.usersService.assertMayManage(user, id);
    await this.usersService.remove(id);
    return undefined;
  }

  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.USERS_RESTORE)
  @ApiOperation({
    summary: 'بازیابی کاربر حذف‌شده',
    description: 'نقش و یکتایی کد ملی/تلفن پیش از بازیابی بررسی می‌شوند.',
  })
  @ApiOkResponse({ type: UserResponseEnvelopeDto })
  @ApiNotFoundResponse({ description: 'کاربر یافت نشد.', type: ApiErrorResponseDto })
  @ApiResponse({
    status: 400,
    description: 'کاربر حذف نشده یا نقش معتبر نیست.',
    type: ApiErrorResponseDto,
  })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async restore(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    await this.usersService.assertMayManage(user, id);
    return this.usersService.restore(id);
  }
}
