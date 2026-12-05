import { applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { ApiErrorResponseDto } from '@common/dto/api-error-response.dto';
import { STATUS_MESSAGES } from '@common/constants/messages.fa';

export const ApiErrors = () =>
  applyDecorators(
    ...[400, 401, 403, 404, 409, 413, 429, 500, 503].map((status) =>
      ApiResponse({
        status,
        type: ApiErrorResponseDto,
        description: STATUS_MESSAGES[status] ?? 'خطا',
      }),
    ),
  );
