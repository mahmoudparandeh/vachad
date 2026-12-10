import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { MESSAGES } from '@common/constants/messages.fa';
import { PERMISSIONS } from '@common/constants/rbac.constants';
import { RequirePermissions } from '@common/decorators/require-permissions.decorator';
import { ApiErrorResponseDto } from '@common/dto/api-error-response.dto';
import { MessageEnvelopeDto } from '@common/dto/success-envelope.dto';
import { AssignPermissionsDto } from './dto/assign-permissions.dto';
import { CreateRoleDto } from './dto/create-role.dto';
import { ListRolesQueryDto } from './dto/list-roles-query.dto';
import {
  RoleDetailResponseEnvelopeDto,
  RoleListResponseEnvelopeDto,
  RolePermissionsResponseEnvelopeDto,
  RoleResponseEnvelopeDto,
} from './dto/role-response.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { RolesService } from './roles.service';
import { ApiErrors } from '@common/decorators/api-errors.decorator';

@ApiTags('نقش‌ها')
@ApiBearerAuth('access-token')
@Controller('admin/roles')
@ApiErrors()
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.ROLES_CREATE)
  @ApiOperation({ summary: 'ایجاد نقش' })
  @ApiCreatedResponse({ type: RoleResponseEnvelopeDto })
  @ApiConflictResponse({
    description: 'نام یا نامک نقش تکراری است.',
    type: ApiErrorResponseDto,
  })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async create(@Body() dto: CreateRoleDto) {
    return this.rolesService.create(dto);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.ROLES_READ)
  @ApiOperation({ summary: 'فهرست نقش‌ها' })
  @ApiOkResponse({ type: RoleListResponseEnvelopeDto })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async findAll(@Query() query: ListRolesQueryDto) {
    return this.rolesService.findAll(query);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.ROLES_READ)
  @ApiOperation({ summary: 'جزئیات نقش همراه با دسترسی‌ها' })
  @ApiOkResponse({ type: RoleDetailResponseEnvelopeDto })
  @ApiNotFoundResponse({ description: 'نقش یافت نشد.', type: ApiErrorResponseDto })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.rolesService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.ROLES_UPDATE)
  @ApiOperation({ summary: 'ویرایش نقش' })
  @ApiOkResponse({ type: RoleDetailResponseEnvelopeDto })
  @ApiNotFoundResponse({ description: 'نقش یافت نشد.', type: ApiErrorResponseDto })
  @ApiConflictResponse({ description: 'نام یا نامک تکراری است.', type: ApiErrorResponseDto })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRoleDto) {
    return this.rolesService.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.ROLES_DELETE)
  @ApiOperation({ summary: 'حذف نرم نقش' })
  @ApiOkResponse({ type: MessageEnvelopeDto })
  @ApiNotFoundResponse({ description: 'نقش یافت نشد.', type: ApiErrorResponseDto })
  @ApiResponse({
    status: 400,
    description: 'نقش سیستمی قابل حذف نیست.',
    type: ApiErrorResponseDto,
  })
  @ApiConflictResponse({
    description: 'نقش به کاربرانی تخصیص داده شده است.',
    type: ApiErrorResponseDto,
  })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.rolesService.remove(id);
    return undefined;
  }

  @Get(':id/permissions')
  @RequirePermissions(PERMISSIONS.ROLES_READ)
  @ApiOperation({ summary: 'دسترسی‌های یک نقش' })
  @ApiOkResponse({ type: RolePermissionsResponseEnvelopeDto })
  @ApiNotFoundResponse({ description: 'نقش یافت نشد.', type: ApiErrorResponseDto })
  async listPermissions(@Param('id', ParseUUIDPipe) id: string) {
    return this.rolesService.listPermissions(id);
  }

  @Post(':id/permissions')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.PERMISSIONS_ASSIGN)
  @ApiOperation({ summary: 'تخصیص دسترسی به نقش' })
  @ApiOkResponse({ type: RolePermissionsResponseEnvelopeDto })
  @ApiNotFoundResponse({
    description: 'نقش یا دسترسی یافت نشد.',
    type: ApiErrorResponseDto,
  })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async assignPermissions(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignPermissionsDto,
  ) {
    return this.rolesService.assignPermissions(id, dto);
  }

  @Delete(':id/permissions/:permissionId')
  @RequirePermissions(PERMISSIONS.PERMISSIONS_ASSIGN)
  @ApiOperation({ summary: 'حذف دسترسی از نقش' })
  @ApiOkResponse({
    type: RolePermissionsResponseEnvelopeDto,
    description: MESSAGES.SUCCESS,
  })
  @ApiNotFoundResponse({
    description: 'نقش یا تخصیص دسترسی یافت نشد.',
    type: ApiErrorResponseDto,
  })
  async removePermission(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('permissionId', ParseUUIDPipe) permissionId: string,
  ) {
    return this.rolesService.removePermission(id, permissionId);
  }
}
