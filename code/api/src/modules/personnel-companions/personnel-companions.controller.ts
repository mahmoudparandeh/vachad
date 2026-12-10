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
  ApiBody,
  ApiExtraModels,
  getSchemaPath,
} from '@nestjs/swagger';
import { PERMISSIONS } from '@common/constants/rbac.constants';
import { RequirePermissions } from '@common/decorators/require-permissions.decorator';
import { ApiErrors } from '@common/decorators/api-errors.decorator';
import { MessageEnvelopeDto } from '@common/dto/success-envelope.dto';
import { PersonnelCompanionsService } from './personnel-companions.service';
import {
  CreateCompanionDto,
  UpdateCompanionDto,
  CreateUnifiedCompanionDto,
  UpdateUnifiedCompanionDto,
} from './dto/companion-write.dto';
import { validatedPersonBody } from '@modules/persons/validated-person-body.pipe';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { CompanionAllQueryDto, CompanionQueryDto } from './dto/companion-query.dto';
import {
  CompanionAllEnvelopeDto,
  CompanionEnvelopeDto,
  CompanionListEnvelopeDto,
} from './dto/companion-response.dto';

@ApiTags('همراهان پرسنل')
@ApiBearerAuth('access-token')
@ApiErrors()
@Controller('admin/personnel-companions')
@ApiExtraModels(
  CreateCompanionDto,
  UpdateCompanionDto,
  CreateUnifiedCompanionDto,
  UpdateUnifiedCompanionDto,
)
export class PersonnelCompanionsController {
  constructor(private readonly service: PersonnelCompanionsService) {}
  @Post()
  @RequirePermissions(PERMISSIONS.COMPANIONS_CREATE)
  @ApiOperation({
    summary: 'ایجاد همراه پرسنلی',
    description:
      'بدنه {person, companion} یا قرارداد قدیمی انتخاب personId. مجوز personnel-companions.create همراه persons.read و برای هویت جدید persons.create الزامی است. کد ملی در تراکنش نهایی تعیین‌کننده است و هویت موجود بازنویسی نمی‌شود. والد پرونده پرسنلی حذف‌نشده است، نه Person؛ تایید وضعیت والد لازم نیست. شهر ارسالی باید فعال باشد. هیچ حساب یا پرونده خودکاری ساخته نمی‌شود؛ چند همراه با یک شخص مجاز است.',
  })
  @ApiCreatedResponse({ type: CompanionEnvelopeDto })
  @ApiBody({
    schema: {
      oneOf: [
        { $ref: getSchemaPath(CreateUnifiedCompanionDto) },
        { $ref: getSchemaPath(CreateCompanionDto) },
      ],
    },
  })
  create(
    @Body(validatedPersonBody(CreateUnifiedCompanionDto, CreateCompanionDto, 'companion'))
    dto: CreateCompanionDto | CreateUnifiedCompanionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.create(dto, actor);
  }
  @Get()
  @RequirePermissions(PERMISSIONS.COMPANIONS_READ)
  @ApiOperation({
    summary: 'فهرست صفحه‌بندی‌شده همراهان',
    description:
      'data شامل items و meta؛ فیلتر و جستجوی هویتی فقط روی شخص همراه است. همراه، شخص همراه و والد باید حذف‌نشده باشند. اطلاعات هویتی فقط برای مدیر دارای مجوز نمایش داده می‌شود.',
  })
  @ApiOkResponse({ type: CompanionListEnvelopeDto })
  findAll(@Query() query: CompanionQueryDto) {
    return this.service.findAll(query);
  }
  @Get('all')
  @RequirePermissions(PERMISSIONS.COMPANIONS_READ)
  @ApiOperation({
    summary: 'همه همراهان یک پرونده بدون صفحه‌بندی',
    description:
      'parentId با UUID معتبر الزامی است؛ حذف آن ۴۰۰، والد ناموجود یا حذف‌شده ۴۰۴. data آرایه مستقیم تمام نتایج بدون سقف، items یا meta است. page و limit خطای ۴۰۰ دارند. هیچ والد پیش‌فرض یا فهرست همه والدها وجود ندارد.',
  })
  @ApiOkResponse({ type: CompanionAllEnvelopeDto })
  all(@Query() query: CompanionAllQueryDto) {
    return this.service.all(query);
  }
  @Get(':id')
  @RequirePermissions(PERMISSIONS.COMPANIONS_READ)
  @ApiOperation({
    summary: 'جزئیات همراه پرسنلی',
    description:
      'شخص، شهر و اطلاعات پایه پرونده والد؛ تاریخ تولد فقط تاریخ است. ناموجود، حذف‌شده یا شخص و والد حذف‌شده خطای ۴۰۴. جزئیات شهر حذف‌شده null و شناسه ذخیره‌شده حفظ می‌شود.',
  })
  @ApiOkResponse({ type: CompanionEnvelopeDto })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }
  @Patch(':id')
  @RequirePermissions(PERMISSIONS.COMPANIONS_UPDATE)
  @ApiOperation({
    summary: 'ویرایش ارتباط همراه',
    description:
      'بدنه {person?, companion?}؛ هویت شخص فعلی با persons.update و مجوز ویرایش همراه به صورت مشترک و اتمیک تغییر می‌کند. تغییر personId حتی در قرارداد مسطح قدیمی اکنون ممنوع و خطای ۴۰۰ است. قرارداد قدیمی parentId، cityId و relationship حفظ شده است. null فقط فیلدهای nullable را پاک می‌کند. ویرایش فقط شخص زمان همراه را تغییر نمی‌دهد و برعکس.',
  })
  @ApiOkResponse({ type: CompanionEnvelopeDto })
  @ApiBody({
    schema: {
      oneOf: [
        { $ref: getSchemaPath(UpdateUnifiedCompanionDto) },
        { $ref: getSchemaPath(UpdateCompanionDto) },
      ],
    },
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(validatedPersonBody(UpdateUnifiedCompanionDto, UpdateCompanionDto, 'companion'))
    dto: UpdateCompanionDto | UpdateUnifiedCompanionDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.update(id, dto, actor);
  }
  @Delete(':id')
  @RequirePermissions(PERMISSIONS.COMPANIONS_DELETE)
  @ApiOperation({
    summary: 'حذف نرم همراه',
    description:
      'فقط deletedAt همراه ثبت می‌شود؛ شخص، پرونده والد، شهر، حساب‌ها و روابط مستقل دست‌نخورده‌اند. حذف تکراری ۴۰۴ است؛ حذف نرم والد همراهان را فیزیکی حذف نمی‌کند.',
  })
  @ApiOkResponse({ type: MessageEnvelopeDto })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.remove(id);
  }
}
