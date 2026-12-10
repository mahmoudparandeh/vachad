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
import { PersonnelService } from './personnel.service';
import {
  CreatePersonnelDto,
  UpdatePersonnelDto,
  CreateUnifiedPersonnelDto,
  UpdateUnifiedPersonnelDto,
} from './dto/personnel-write.dto';
import { validatedPersonBody } from '@modules/persons/validated-person-body.pipe';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { PersonnelAllQueryDto, PersonnelQueryDto } from './dto/personnel-query.dto';
import {
  PersonnelAllEnvelopeDto,
  PersonnelEnvelopeDto,
  PersonnelListEnvelopeDto,
} from './dto/personnel-response.dto';

@ApiTags('مدیریت پرسنل')
@ApiBearerAuth('access-token')
@ApiErrors()
@Controller('admin/personnel')
@ApiExtraModels(
  CreatePersonnelDto,
  UpdatePersonnelDto,
  CreateUnifiedPersonnelDto,
  UpdateUnifiedPersonnelDto,
)
export class PersonnelController {
  constructor(private readonly service: PersonnelService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.PERSONNEL_CREATE)
  @ApiOperation({
    summary: 'ایجاد پرونده پرسنلی',
    description:
      'بدنه یکپارچه {person, personnel} یا قرارداد قدیمی انتخاب personId. علاوه بر personnel.create، مجوز persons.read و برای شخص جدید persons.create الزامی است. تشخیص نهایی فقط با کد ملی و در همان تراکنش انجام می‌شود؛ هویت موجود هرگز بازنویسی نمی‌شود. شرکت برای بدنه یکپارچه فعال و حذف‌نشده و مراجع ارسالی فعال هستند. وضعیت‌ها مستقل و پیش‌فرض UNDER_REVIEW هستند.',
  })
  @ApiCreatedResponse({ type: PersonnelEnvelopeDto })
  @ApiBody({
    schema: {
      oneOf: [
        { $ref: getSchemaPath(CreateUnifiedPersonnelDto) },
        { $ref: getSchemaPath(CreatePersonnelDto) },
      ],
    },
  })
  create(
    @Body(validatedPersonBody(CreateUnifiedPersonnelDto, CreatePersonnelDto, 'personnel'))
    dto: CreatePersonnelDto | CreateUnifiedPersonnelDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.create(dto, actor);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.PERSONNEL_READ)
  @ApiOperation({
    summary: 'فهرست صفحه‌بندی‌شده پرسنل',
    description:
      'data شامل items و meta است. حذف‌شده‌ها و پرونده دارای شخص یا شرکت حذف‌شده نمایش داده نمی‌شوند. شرکت غیرفعال و ارتباط قدیمی با مرجع غیرفعال حفظ می‌شوند. کد ملی و تلفن فقط برای مدیر مجاز بدون پوشاندن ارقام است.',
  })
  @ApiOkResponse({ type: PersonnelListEnvelopeDto })
  findAll(@Query() query: PersonnelQueryDto) {
    return this.service.findAll(query);
  }

  @Get('all')
  @RequirePermissions(PERMISSIONS.PERSONNEL_READ)
  @ApiOperation({
    summary: 'تمام پرسنل بدون صفحه‌بندی',
    description:
      'data آرایه تمام نتایج است؛ بدون سقف پنهان، items یا meta. همه فیلترها، جستجو و ترتیب فهرست عادی پشتیبانی می‌شوند. page و limit مجاز نیستند و خطای ۴۰۰ دارند.',
  })
  @ApiOkResponse({ type: PersonnelAllEnvelopeDto })
  all(@Query() query: PersonnelAllQueryDto) {
    return this.service.all(query);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.PERSONNEL_READ)
  @ApiOperation({
    summary: 'جزئیات پرونده پرسنلی',
    description:
      'شخص، شرکت و مراجع با فیلدهای مجاز؛ جزئیات مرجع حذف‌شده null می‌شود و شناسه ذخیره‌شده حفظ می‌شود. ناموجود یا حذف‌شده خطای ۴۰۴.',
  })
  @ApiOkResponse({ type: PersonnelEnvelopeDto })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.PERSONNEL_UPDATE)
  @ApiOperation({
    summary: 'ویرایش پرونده پرسنلی',
    description:
      'بدنه {person?, personnel?}؛ person فقط هویت شخص فعلی را با مجوز اضافی persons.update ویرایش می‌کند. هر دو تغییر اتمیک هستند. ویرایش فقط شخص زمان پرونده را تغییر نمی‌دهد و برعکس. personId و ترکیب فیلدهای مسطح با بدنه تو در تو ممنوع است؛ PATCH مسطح قدیمی فقط برای پرونده حفظ شده است. حذف فیلد مقدار را حفظ و null فقط فیلدهای nullable را پاک می‌کند.',
  })
  @ApiOkResponse({ type: PersonnelEnvelopeDto })
  @ApiBody({
    schema: {
      oneOf: [
        { $ref: getSchemaPath(UpdateUnifiedPersonnelDto) },
        { $ref: getSchemaPath(UpdatePersonnelDto) },
      ],
    },
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(validatedPersonBody(UpdateUnifiedPersonnelDto, UpdatePersonnelDto, 'personnel'))
    dto: UpdatePersonnelDto | UpdateUnifiedPersonnelDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.service.update(id, dto, actor);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.PERSONNEL_DELETE)
  @ApiOperation({
    summary: 'حذف نرم پرونده پرسنلی',
    description:
      'فقط deletedAt پرونده ثبت می‌شود؛ شخص، شرکت، مراجع، نمایندگان و حساب‌ها حفظ می‌شوند. تکرار حذف خطای ۴۰۴ دارد.',
  })
  @ApiOkResponse({ type: MessageEnvelopeDto })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.remove(id);
  }
}
