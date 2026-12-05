import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { PERMISSIONS } from '@common/constants/rbac.constants';
import { RequirePermissions } from '@common/decorators/require-permissions.decorator';
import { ApiErrorResponseDto } from '@common/dto/api-error-response.dto';
import { ListPermissionsQueryDto } from './dto/list-permissions-query.dto';
import { PermissionListResponseEnvelopeDto } from './dto/permission-response.dto';
import { PermissionsService } from './permissions.service';
import { ApiErrors } from '@common/decorators/api-errors.decorator';

@ApiTags('permissions')
@ApiBearerAuth('access-token')
@Controller('permissions')
@ApiErrors()
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PERMISSIONS_READ)
  @ApiOperation({ summary: 'فهرست دسترسی‌ها' })
  @ApiOkResponse({ type: PermissionListResponseEnvelopeDto })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async findAll(@Query() query: ListPermissionsQueryDto) {
    return this.permissionsService.findAll(query);
  }
}
