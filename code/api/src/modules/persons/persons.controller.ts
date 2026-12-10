import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrors } from '@common/decorators/api-errors.decorator';
import { RequirePermissions } from '@common/decorators/require-permissions.decorator';
import { PERMISSIONS } from '@common/constants/rbac.constants';
import { PersonLookupDto } from './dto/person-input.dto';
import { PersonLookupEnvelopeDto } from './dto/person-response.dto';
import { PersonService } from './person.service';

@ApiTags('اشخاص')
@ApiBearerAuth('access-token')
@ApiErrors()
@Controller('admin/persons')
export class PersonsController {
  constructor(private readonly persons: PersonService) {}
  @Post('lookup')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.PERSONS_READ)
  @ApiOperation({
    summary: 'استعلام فقط خواندنی شخص با کد ملی',
    description:
      'فقط مدیر دارای persons.read؛ فاقد هرگونه تغییر یا اطلاعات حساب. شخص حذف شده مانند شخص ناموجود است.',
  })
  @ApiOkResponse({ type: PersonLookupEnvelopeDto })
  lookup(@Body() dto: PersonLookupDto) {
    return this.persons.lookup(dto.nationalCode);
  }
}
