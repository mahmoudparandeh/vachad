import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { PERMISSIONS } from '@common/constants/rbac.constants';
import { RequirePermissions } from '@common/decorators/require-permissions.decorator';
import { ApiErrors } from '@common/decorators/api-errors.decorator';
import { MessageEnvelopeDto } from '@common/dto/success-envelope.dto';
import { CreateCompanyDto, UpdateCompanyDto } from './dto/company-write.dto';
import { CompanyAllQueryDto, CompanyQueryDto } from './dto/company-query.dto';
import {
  CompanyAllEnvelopeDto,
  CompanyEnvelopeDto,
  CompanyListEnvelopeDto,
  CompanyTypeBasedEnvelopeDto,
} from './dto/company-response.dto';
import { CompaniesService } from './companies.service';

@ApiTags('شرکت‌ها')
@ApiBearerAuth('access-token')
@ApiErrors()
@Controller('admin/companies')
export class CompaniesController {
  constructor(private readonly service: CompaniesService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.COMPANIES_CREATE)
  @ApiOperation({
    summary: 'ایجاد شرکت و نمایندگان',
    description:
      'تراکنش یکپارچه؛ نوع یک بدون والد، سایر انواع با شرکت والد حذف‌نشده؛ بدون ترتیب اجباری نوع والد. نمایندگان کاربران حذف‌نشده هستند؛ [] مجاز و تکرار ممنوع. والد یا نمایندهٔ نامعتبر ۴۰۰ و بدون تغییر داده.',
  })
  @ApiCreatedResponse({ type: CompanyEnvelopeDto })
  create(@Body() dto: CreateCompanyDto) {
    return this.service.create(dto);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.COMPANIES_READ)
  @ApiOperation({
    summary: 'فهرست صفحه‌بندی‌شدهٔ شرکت‌ها',
    description:
      'فقط شرکت‌های حذف‌نشده با والد پایه و نمایندگان امن؛ data شامل items و meta است. فیلتر نام با search، نوع، وضعیت و والد؛ نتیجه همیشه تخت است.',
  })
  @ApiOkResponse({ type: CompanyListEnvelopeDto })
  findAll(@Query() query: CompanyQueryDto) {
    return this.service.findAll(query);
  }

  @Get('all')
  @RequirePermissions(PERMISSIONS.COMPANIES_READ)
  @ApiOperation({
    summary: 'همهٔ شرکت‌ها به صورت آرایهٔ تخت',
    description:
      'data آرایهٔ تمام نتایج منطبق، بدون صفحه‌بندی، items، meta یا children است؛ page، limit و hierarchical ممنوع‌اند (۴۰۰). همهٔ فیلدهای شرکت، والد پایهٔ غیر بازگشتی و نمایندگان امن برگردانده می‌شوند.',
  })
  @ApiOkResponse({ type: CompanyAllEnvelopeDto })
  all(@Query() query: CompanyAllQueryDto) {
    return this.service.all(query);
  }

  @Get('type-based')
  @RequirePermissions(PERMISSIONS.COMPANIES_READ)
  @ApiOperation({
    summary: 'همهٔ شرکت‌ها گروه‌بندی‌شده بر اساس نوع',
    description:
      'همان نتایج و ترتیب all؛ data دقیقاً چهار کلید 1، 2، 3، 4 با آرایه دارد، حتی خالی. گروه فقط از enum شرکت تعیین می‌شود؛ بدون درخت یا صفحه‌بندی. همهٔ فیلترهای all پشتیبانی می‌شوند؛ page، limit و hierarchical ممنوع‌اند.',
  })
  @ApiOkResponse({ type: CompanyTypeBasedEnvelopeDto })
  typeBased(@Query() query: CompanyAllQueryDto) {
    return this.service.typeBased(query);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.COMPANIES_READ)
  @ApiOperation({
    summary: 'جزئیات شرکت',
    description:
      'همهٔ فیلدها با والد پایه و نمایندگان امن حذف‌نشده؛ UUID نامعتبر ۴۰۰ و شرکت ناموجود/حذف‌شده ۴۰۴.',
  })
  @ApiOkResponse({ type: CompanyEnvelopeDto })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.COMPANIES_UPDATE)
  @ApiOperation({
    summary: 'ویرایش شرکت، والد و نمایندگان',
    description:
      'نوع و والد مؤثر همیشه بررسی می‌شوند؛ خود یا زیرمجموعه والد نمی‌شود. حذف representatives همهٔ تخصیص‌ها را حفظ و [] همه را پاک می‌کند. تغییرات و پیوندها در تراکنش با قفل سلسله‌مراتب؛ والد خودکار پاک نمی‌شود.',
  })
  @ApiOkResponse({ type: CompanyEnvelopeDto })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCompanyDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.COMPANIES_DELETE)
  @ApiOperation({
    summary: 'حذف نرم شرکت',
    description:
      'فرزند حذف‌نشده حتی غیرفعال مانع حذف است (۴۰۹). شرکت و پیوندهای نمایندگی نرم حذف می‌شوند؛ کاربران، فایل‌ها و بایت‌ها دست‌نخورده می‌مانند. ناموجود/حذف‌شده ۴۰۴.',
  })
  @ApiOkResponse({ type: MessageEnvelopeDto })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.remove(id);
  }
}
