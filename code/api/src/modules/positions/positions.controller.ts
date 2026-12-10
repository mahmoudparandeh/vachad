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
import {
  ReferenceFiltersDto,
  ReferenceListQueryDto,
} from '@modules/reference-data/dto/reference-query.dto';
import {
  CreateReferenceDto,
  UpdateReferenceDto,
} from '@modules/reference-data/dto/reference-write.dto';
import {
  ReferenceAllResponseEnvelopeDto,
  ReferenceListResponseEnvelopeDto,
  ReferenceResponseEnvelopeDto,
} from '@modules/reference-data/dto/reference-response.dto';
import { PositionsService } from './positions.service';

@ApiTags('سمت‌ها')
@ApiBearerAuth('access-token')
@ApiErrors()
@Controller('admin/positions')
export class PositionsController {
  constructor(private readonly service: PositionsService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.POSITIONS_CREATE)
  @ApiOperation({
    summary: 'ایجاد سمت',
    description:
      'نام در والد یا ریشه حتی پس از حذف نرم رزرو است (۴۰۹). والد باید در همین مجموعه موجود و حذف‌نشده باشد (۴۰۰)؛ فرزند فعال زیر والد غیرفعال مجاز نیست (۴۰۹).',
  })
  @ApiCreatedResponse({ type: ReferenceResponseEnvelopeDto })
  create(@Body() dto: CreateReferenceDto) {
    return this.service.create(dto);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.POSITIONS_READ)
  @ApiOperation({
    summary: 'فهرست صفحه‌بندی‌شدهٔ سمت‌ها',
    description:
      'حذف‌شده‌ها کنار گذاشته می‌شوند. صفحه‌بندی روی رکوردهای فیلترشده پیش از ساخت جنگل است؛ meta.total تعداد رکوردهاست. والد خارج از صفحه/فیلتر وارد نمی‌شود و فرزند منطبق ریشهٔ نتیجه است.',
  })
  @ApiOkResponse({ type: ReferenceListResponseEnvelopeDto })
  findAll(@Query() query: ReferenceListQueryDto) {
    return this.service.findAll(query);
  }

  @Get('all')
  @RequirePermissions(PERMISSIONS.POSITIONS_READ)
  @ApiOperation({
    summary: 'تمام سمت‌ها بدون صفحه‌بندی',
    description:
      'تمام نتایج منطبق بدون محدودیت تعداد؛ page و limit ممنوع‌اند (۴۰۰). parentId=null برای ریشه‌ها، UUID برای فرزندان مستقیم و نبود آن برای همهٔ سطوح است. جنگل فقط از رکوردهای منطبق ساخته می‌شود.',
  })
  @ApiOkResponse({ type: ReferenceAllResponseEnvelopeDto })
  all(@Query() query: ReferenceFiltersDto) {
    return this.service.all(query);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.POSITIONS_READ)
  @ApiOperation({
    summary: 'جزئیات سمت',
    description:
      'فقط رکورد حذف‌نشده؛ UUID نامعتبر ۴۰۰ و رکورد ناموجود یا حذف‌شده ۴۰۴. محتوای والد برگردانده نمی‌شود.',
  })
  @ApiOkResponse({ type: ReferenceResponseEnvelopeDto })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.POSITIONS_UPDATE)
  @ApiOperation({
    summary: 'ویرایش سمت، والد و وضعیت',
    description:
      'چرخهٔ خود/زیرمجموعه ممنوع (۴۰۰). والد ناموجود/حذف‌شده/مجموعهٔ دیگر ۴۰۰؛ نام تکراری، والد غیرفعال برای فرزند فعال یا غیرفعال‌سازی با فرزند فعال ۴۰۹. تغییرات هم‌زمان در تراکنش سری می‌شوند.',
  })
  @ApiOkResponse({ type: ReferenceResponseEnvelopeDto })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateReferenceDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.POSITIONS_DELETE)
  @ApiOperation({
    summary: 'حذف نرم سمت',
    description:
      'داشتن هر فرزند حذف‌نشده (حتی غیرفعال) مانع حذف است (۴۰۹). حذف بدون انتقال یا حذف آبشاری؛ داده حفظ و از خواندن‌ها مخفی می‌شود. هدف ناموجود/حذف‌شده ۴۰۴.',
  })
  @ApiOkResponse({ type: MessageEnvelopeDto })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.remove(id);
  }
}
