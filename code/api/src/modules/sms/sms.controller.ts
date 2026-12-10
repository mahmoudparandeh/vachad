import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { RequirePermissions } from '@common/decorators/require-permissions.decorator';
import { ApiErrors } from '@common/decorators/api-errors.decorator';
import { PERMISSIONS } from '@common/constants/rbac.constants';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { SendSmsDto } from './dto/send-sms.dto';
import { SmsSendEnvelopeDto } from './dto/sms-response.dto';
import { SmsService } from './sms.service';
import { SmsLogsQueryDto } from './dto/sms-logs-query.dto';
import { SmsLogListEnvelopeDto } from './dto/sms-log-response.dto';

@ApiTags('پیامک')
@ApiBearerAuth('access-token')
@ApiErrors()
@Controller('admin/sms')
export class SmsController {
  constructor(private readonly sms: SmsService) {}

  @Post('send')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions(PERMISSIONS.SMS_SEND)
  @ApiOperation({ summary: 'ارسال پیامک گروهی', description: 'شمارهٔ همراه از Person مرتبط با User یا WebsiteUser خوانده می‌شود. پاسخ، نتیجهٔ مستقل هر گیرنده را برمی‌گرداند؛ SENT فقط پذیرش درگاه است و به معنی تحویل نیست. پس از timeout یا پاسخ ناقص، failover خودکار برای جلوگیری از پیامک تکراری انجام نمی‌شود.' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'کلید اختیاری ۸ تا ۶۴ نویسه برای جلوگیری از ارسال تکراری در retry شبکه.' })
  @ApiBody({ type: SendSmsDto, examples: { partial: { summary: 'نمونهٔ موفقیت جزئی', value: { userIds: ['6b9f68cb-b162-49e5-b05c-c64b04dcddc3', '00000000-0000-4000-8000-000000000000'], message: 'ورود شما ثبت شد.', category: 'LOGIN', accountType: 'ADMIN' } } } })
  @ApiResponse({ status: 200, description: 'درخواست پردازش شد؛ نتیجهٔ هر گیرنده در data.results است.', type: SmsSendEnvelopeDto })
  @ApiResponse({ status: 401, description: 'احراز هویت لازم است.' })
  @ApiResponse({ status: 403, description: 'مجوز sms.send لازم است.' })
  @ApiResponse({ status: 409, description: 'کلید جلوگیری از تکرار با دادهٔ دیگری استفاده شده است یا درخواست همسان هنوز در حال پردازش است.' })
  @ApiResponse({ status: 503, description: 'پیامک غیرفعال است یا ظرفیت/ارائه‌دهنده در دسترس نیست.' })
  async send(@Body() input: SendSmsDto, @CurrentUser() actor: AuthenticatedUser, @Headers('idempotency-key') key?: string) {
    return this.sms.send(input, actor, key);
  }

  @Get('logs')
  @RequirePermissions(PERMISSIONS.SMS_SEND)
  @ApiOperation({ summary: 'مشاهدهٔ لاگ‌های پیامک', description: 'لاگ‌های حذف‌نشدهٔ پیامک برای اپراتور مجاز؛ متن پیام هرگز ذخیره یا نمایش داده نمی‌شود و شماره‌ها ماسک هستند.' })
  @ApiResponse({ status: 200, description: 'فهرست لاگ‌های پیامک.', type: SmsLogListEnvelopeDto })
  async logs(@Query() query: SmsLogsQueryDto, @CurrentUser() actor: AuthenticatedUser) { return this.sms.listLogs(query, actor); }
}
