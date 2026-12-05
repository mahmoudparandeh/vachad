import { Body, Controller, Get, Post } from '@nestjs/common';

import { Public } from '@common/decorators/public.decorator';
import { TestValidationDto } from './test-validation.dto';

// The fixture routes exist only to exercise the HTTP pipeline (pipe, filter,
// interceptor). They are marked public so the global auth guard does not make
// the Phase 1 suites depend on authentication fixtures.
@Public()
@Controller('__test__')
export class TestController {
  @Post('validation')
  validate(@Body() dto: TestValidationDto): TestValidationDto {
    return dto;
  }

  @Get('already-wrapped')
  alreadyWrapped(): { success: true; message: string; data: { id: number } } {
    return { success: true, message: 'already-wrapped', data: { id: 1 } };
  }

  @Get('boom')
  boom(): never {
    throw new Error('secret database password');
  }
}
