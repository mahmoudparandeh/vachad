import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { MESSAGES } from '@common/constants/messages.fa';
import { Public } from '@common/decorators/public.decorator';
import { ResponseMessage } from '@common/decorators/response-message.decorator';
import { ApiErrorResponseDto } from '@common/dto/api-error-response.dto';
import { HealthService } from './health.service';
import { HealthResponseDto } from './dto/health-response.dto';

@ApiTags('سلامت سرویس')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Public()
  @Get()
  @ResponseMessage(MESSAGES.HEALTH_OK)
  @ApiOperation({
    summary: 'بررسی سلامت سرویس',
    description:
      'وضعیت فرآیند و اتصال به پایگاه داده را برمی‌گرداند. برای healthcheck داکر استفاده می‌شود.',
  })
  @ApiOkResponse({ type: HealthResponseDto })
  @ApiResponse({
    status: 503,
    description: 'اتصال به پایگاه داده برقرار نیست.',
    type: ApiErrorResponseDto,
  })
  async check(): Promise<HealthResponseDto['data']> {
    return this.healthService.check();
  }
}
