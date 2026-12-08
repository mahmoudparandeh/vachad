import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { SmsCategory, SmsStatus } from '@/generated/prisma/enums';

export class SmsLogsQueryDto {
  @ApiPropertyOptional({ enum: SmsCategory, description: 'فیلتر دسته‌بندی پیامک' })
  @IsOptional()
  @IsEnum(SmsCategory, { message: 'دسته‌بندی پیامک معتبر نیست.' })
  category?: SmsCategory;

  @ApiPropertyOptional({ enum: SmsStatus, description: 'فیلتر وضعیت پیامک' })
  @IsOptional()
  @IsEnum(SmsStatus, { message: 'وضعیت پیامک معتبر نیست.' })
  status?: SmsStatus;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 50, description: 'حداکثر تعداد رکورد' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit باید عدد صحیح باشد.' })
  @Min(1, { message: 'limit حداقل یک است.' })
  @Max(100, { message: 'limit حداکثر صد است.' })
  limit = 50;
}
