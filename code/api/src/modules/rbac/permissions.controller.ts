import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { PERMISSIONS } from '@common/constants/rbac.constants';
import { RequirePermissions } from '@common/decorators/require-permissions.decorator';
import { ApiErrorResponseDto } from '@common/dto/api-error-response.dto';
import { ListPermissionsQueryDto } from './dto/list-permissions-query.dto';
import { PermissionListResponseEnvelopeDto } from './dto/permission-response.dto';
import { PermissionsService } from './permissions.service';
import { ApiErrors } from '@common/decorators/api-errors.decorator';

@ApiTags('دسترسی‌ها')
@ApiBearerAuth('access-token')
@Controller('admin/permissions')
@ApiErrors()
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.PERMISSIONS_READ)
  @ApiOperation({
    summary: 'فهرست کامل دسترسی‌ها بدون صفحه‌بندی',
    description:
      'همهٔ مجوزهای حذف‌نشده به ترتیب صعودی نامک؛ جستجو در نام و نامک. page و limit پذیرفته نمی‌شوند. دادهٔ پاسخ آرایه است و items/meta ندارد.',
  })
  @ApiOkResponse({ type: PermissionListResponseEnvelopeDto })
  @ApiResponse({ status: 403, description: 'دسترسی ندارید.', type: ApiErrorResponseDto })
  async findAll(@Query() query: ListPermissionsQueryDto) {
    return this.permissionsService.findAll(query);
  }
}
