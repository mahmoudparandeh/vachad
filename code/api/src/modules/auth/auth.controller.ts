import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { Public } from '@common/decorators/public.decorator';
import { ApiErrorResponseDto } from '@common/dto/api-error-response.dto';
import { AuthService } from './auth.service';
import {
  IdentifyDto,
  VerifyOtpDto,
  SetPasswordDto,
  PasswordLoginDto,
  RefreshDto,
} from './dto/auth-request.dto';
import { OtpPurpose, AuthChallengePurpose } from '@/generated/prisma/enums';
import { AuthenticatedOnly } from '@common/decorators/require-permissions.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import type { AccountPrincipal } from '@common/interfaces/authenticated-user.interface';
import { AuthContext, type AccountType } from './account-context';
import { ApiErrors } from '@common/decorators/api-errors.decorator';
import { MessageEnvelopeDto } from '@common/dto/success-envelope.dto';
import {
  ChallengeEnvelopeDto,
  IdentifyEnvelopeDto,
  MeEnvelopeDto,
  OtpRequestEnvelopeDto,
  TokenEnvelopeDto,
  RoleSelectionEnvelopeDto,
} from './dto/auth-response.dto';

@ApiTags('احراز هویت مدیران')
@Controller(['auth', 'admin/auth'])
@AuthContext('ADMIN')
@ApiErrors()
@ApiExtraModels(RoleSelectionEnvelopeDto)
@ApiResponse({ status: 400, description: 'ورودی نامعتبر', type: ApiErrorResponseDto })
@ApiResponse({ status: 401, description: 'حساب یا مجوز نامعتبر', type: ApiErrorResponseDto })
@ApiResponse({ status: 404, description: 'کاربر یافت نشد', type: ApiErrorResponseDto })
@ApiResponse({ status: 429, description: 'محدودیت نرخ درخواست', type: ApiErrorResponseDto })
export class AuthController {
  protected readonly accountType: AccountType = 'ADMIN';
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('identify')
  @HttpCode(200)
  @ApiOperation({
    summary: 'تشخیص مسیر ورود با کد ملی',
    description: 'پاسخ یکسان برای همه شناسه‌ها؛ مسیر OTP پس از اثبات مالکیت تعیین می‌شود.',
  })
  @ApiOkResponse({ type: IdentifyEnvelopeDto })
  identify(@Body() dto: IdentifyDto) {
    return this.auth.identify(dto.nationalCode, this.accountType);
  }

  @Public()
  @Post('first-login/request-otp')
  @HttpCode(200)
  @ApiOperation({ summary: 'ارسال کد برای اولین تنظیم رمز' })
  @ApiOkResponse({ type: OtpRequestEnvelopeDto })
  @ApiResponse({
    status: 503,
    description: 'پیامک پیکربندی نشده یا ناموفق است',
    type: ApiErrorResponseDto,
  })
  firstRequest(@Body() dto: IdentifyDto) {
    return this.auth.requestOtp(
      dto.nationalCode,
      OtpPurpose.FIRST_PASSWORD_SETUP,
      this.accountType,
    );
  }

  @Public()
  @Post('first-login/verify-otp')
  @HttpCode(200)
  @ApiOperation({ summary: 'تأیید کد اولین ورود و دریافت چالش' })
  @ApiOkResponse({ type: ChallengeEnvelopeDto })
  firstVerify(@Body() dto: VerifyOtpDto) {
    return this.auth.verifyOtp(
      dto.nationalCode,
      dto.code,
      OtpPurpose.FIRST_PASSWORD_SETUP,
      this.accountType,
    );
  }

  @Public()
  @Post('first-login/set-password')
  @HttpCode(200)
  @ApiOperation({ summary: 'تنظیم اولین رمز با چالش و ایجاد نشست' })
  @ApiOkResponse({ type: TokenEnvelopeDto })
  firstSet(@Body() dto: SetPasswordDto) {
    return this.auth.setPassword(
      dto.nationalCode,
      dto.challenge,
      dto.password,
      AuthChallengePurpose.FIRST_PASSWORD_SETUP,
      this.accountType,
    );
  }

  @Public()
  @Post('login/password')
  @HttpCode(200)
  @ApiOperation({ summary: 'ورود با کد ملی و رمز عبور' })
  @ApiOkResponse({ type: TokenEnvelopeDto })
  passwordLogin(@Body() dto: PasswordLoginDto) {
    return this.auth.loginPassword(dto.nationalCode, dto.password, this.accountType);
  }

  @Public()
  @Post('forgot-password/request-otp')
  @HttpCode(200)
  @ApiOperation({ summary: 'ارسال کد بازیابی رمز عبور' })
  @ApiOkResponse({ type: OtpRequestEnvelopeDto })
  @ApiResponse({ status: 503, description: 'ارسال پیامک ناموفق است', type: ApiErrorResponseDto })
  forgotRequest(@Body() dto: IdentifyDto) {
    return this.auth.requestOtp(dto.nationalCode, OtpPurpose.FORGOT_PASSWORD, this.accountType);
  }

  @Public()
  @Post('forgot-password/verify-otp')
  @HttpCode(200)
  @ApiOperation({ summary: 'تأیید کد بازیابی و دریافت چالش' })
  @ApiOkResponse({ type: ChallengeEnvelopeDto })
  forgotVerify(@Body() dto: VerifyOtpDto) {
    return this.auth.verifyOtp(
      dto.nationalCode,
      dto.code,
      OtpPurpose.FORGOT_PASSWORD,
      this.accountType,
    );
  }

  @Public()
  @Post('forgot-password/reset')
  @HttpCode(200)
  @ApiOperation({
    summary: 'بازیابی رمز و ابطال همه نشست‌ها',
    description: 'هیچ توکن ورودی صادر نمی‌شود؛ پس از موفقیت دوباره وارد شوید.',
  })
  @ApiOkResponse({ type: MessageEnvelopeDto, description: 'بدون صدور توکن' })
  reset(@Body() dto: SetPasswordDto) {
    return this.auth.setPassword(
      dto.nationalCode,
      dto.challenge,
      dto.password,
      AuthChallengePurpose.FORGOT_PASSWORD,
      this.accountType,
    );
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({
    summary: 'چرخش یک‌بارمصرف توکن تازه‌سازی',
    description:
      'استفاده مجدد، خانواده توکن و نشست آن را باطل می‌کند. درخواست هم‌زمان refresh نفرستید.',
  })
  @ApiOkResponse({ type: TokenEnvelopeDto })
  refresh(@Body() dto: RefreshDto) {
    return this.auth.refresh(dto.refreshToken, this.accountType);
  }

  @Public()
  @Post('login/otp/request')
  @HttpCode(200)
  @ApiOperation({ summary: 'ارسال کد ورود برای حساب دارای رمز' })
  @ApiOkResponse({ type: OtpRequestEnvelopeDto })
  @ApiResponse({ status: 503, description: 'ارسال پیامک ناموفق است', type: ApiErrorResponseDto })
  loginRequest(@Body() dto: IdentifyDto) {
    return this.auth.requestOtp(dto.nationalCode, OtpPurpose.LOGIN, this.accountType);
  }

  @Public()
  @Post('login/otp/verify')
  @HttpCode(200)
  @ApiOperation({ summary: 'ورود با کد یک‌بارمصرف' })
  @ApiOkResponse({
    schema: {
      oneOf: [
        { $ref: '#/components/schemas/TokenEnvelopeDto' },
        { $ref: '#/components/schemas/ChallengeEnvelopeDto' },
      ],
    },
  })
  loginVerify(@Body() dto: VerifyOtpDto) {
    return this.auth.verifyOtp(dto.nationalCode, dto.code, OtpPurpose.LOGIN, this.accountType);
  }

  @AuthenticatedOnly()
  @ApiBearerAuth('access-token')
  @Post('logout')
  @HttpCode(200)
  @ApiOperation({ summary: 'خروج از نشست جاری' })
  @ApiOkResponse({ type: MessageEnvelopeDto })
  logout(@CurrentUser() user: AccountPrincipal) {
    return this.auth.logout(user);
  }

  @AuthenticatedOnly()
  @ApiBearerAuth('access-token')
  @Post('logout-all')
  @HttpCode(200)
  @ApiOperation({ summary: 'خروج از همه نشست‌ها' })
  @ApiOkResponse({ type: MessageEnvelopeDto })
  logoutAll(@CurrentUser() user: AccountPrincipal) {
    return this.auth.logout(user, true);
  }

  @AuthenticatedOnly()
  @ApiBearerAuth('access-token')
  @Get('me')
  @ApiOperation({ summary: 'اطلاعات امن حساب و مجوزهای فعلی' })
  @ApiOkResponse({ type: MeEnvelopeDto })
  me(@CurrentUser() user: AccountPrincipal) {
    return this.auth.me(user);
  }
}
