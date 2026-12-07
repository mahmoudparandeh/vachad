import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '@common/decorators/public.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { AuthenticatedOnly } from '@common/decorators/require-permissions.decorator';
import { ApiErrors } from '@common/decorators/api-errors.decorator';
import type { AccountPrincipal } from '@common/interfaces/authenticated-user.interface';
import { AuthContext } from './account-context';
import { AuthService } from './auth.service';
import { SelectRoleDto, SwitchRoleDto } from './dto/auth-request.dto';
import { AuthenticatedEnvelopeDto, AvailableRolesEnvelopeDto } from './dto/auth-response.dto';

@ApiTags('احراز هویت مدیران')
@Controller(['auth', 'admin/auth'])
@AuthContext('ADMIN')
@ApiErrors()
@ApiResponse({
  status: 403,
  description: 'نقش به حساب اختصاص ندارد یا نقش قابل استفاده‌ای وجود ندارد.',
})
export class AdminRoleAuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('select-role')
  @HttpCode(200)
  @ApiOperation({
    summary: 'انتخاب اجباری نقش و تکمیل ورود مدیر',
    description:
      'فقط مجوز محدود ROLE_SELECTION پذیرفته می‌شود. حتی حساب تک‌نقشی باید انتخاب کند. مجوز پس از اعتبارسنجی حساب، شخص و تخصیص فعلی به‌صورت اتمی مصرف می‌شود.',
  })
  @ApiOkResponse({ type: AuthenticatedEnvelopeDto })
  select(@Body() dto: SelectRoleDto) {
    return this.auth.selectRole(dto.selectionToken, dto.roleId);
  }

  @AuthenticatedOnly()
  @ApiBearerAuth('access-token')
  @Get('available-roles')
  @ApiOperation({ summary: 'نقش‌های قابل انتخاب حساب جاری مدیر' })
  @ApiOkResponse({ type: AvailableRolesEnvelopeDto })
  available(@CurrentUser() user: AccountPrincipal) {
    return this.auth.availableRoles(user);
  }

  @AuthenticatedOnly()
  @ApiBearerAuth('access-token')
  @Post('switch-role')
  @HttpCode(200)
  @ApiOperation({
    summary: 'تغییر نقش فعال همین نشست مدیر',
    description:
      'فقط نشست عادی معتبر پذیرفته می‌شود. نشست تازه ایجاد نمی‌شود. توکن‌های تازه صادر و توکن دسترسی قبلی با تغییر نسل زمینه نقش باطل می‌شود؛ نشست‌های دیگر تغییر نمی‌کنند.',
  })
  @ApiOkResponse({ type: AuthenticatedEnvelopeDto })
  switch(@CurrentUser() user: AccountPrincipal, @Body() dto: SwitchRoleDto) {
    return this.auth.switchRole(user, dto.roleId);
  }
}
