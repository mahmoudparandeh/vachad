import { ApiProperty } from '@nestjs/swagger';
import { SuccessEnvelopeDto } from '@common/dto/success-envelope.dto';
import { UserAvatarDto, UserRoleSummaryDto } from '@modules/users/dto/user-response.dto';

export class IdentifyResponseDto {
  @ApiProperty({
    enum: ['CONTINUE'],
    example: 'CONTINUE',
    description: 'پاسخ ثابت برای جلوگیری از شناسایی حساب؛ پس از OTP مسیر ادامه تعیین می‌شود.',
  })
  flow!: string;
  @ApiProperty({
    type: [String],
    example: ['PASSWORD', 'OTP'],
    description:
      'همیشه یکسان؛ برای حساب بدون رمز از login/otp/request و verify چالش تنظیم رمز دریافت کنید.',
  })
  methods!: string[];
}
export class IdentifyEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: IdentifyResponseDto }) data!: IdentifyResponseDto;
}
export class OtpRequestResponseDto {
  @ApiProperty({ example: 120, description: 'اعتبار کد به ثانیه' }) expiresIn!: number;
  @ApiProperty({ example: 60, description: 'حداقل فاصله ارسال مجدد به ثانیه' })
  resendAfter!: number;
}
export class OtpRequestEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: OtpRequestResponseDto }) data!: OtpRequestResponseDto;
}
export class ChallengeResponseDto {
  @ApiProperty({
    description: 'چالش تصادفی یک‌بارمصرف؛ در محل امن نگهداری شود.',
    minLength: 43,
    maxLength: 43,
  })
  challenge!: string;
  @ApiProperty({ example: 600, description: 'اعتبار مجوز به ثانیه' }) expiresIn!: number;
}
export class ChallengeEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: ChallengeResponseDto }) data!: ChallengeResponseDto;
}
export class TokenResponseDto {
  @ApiProperty({ description: 'توکن کوتاه‌عمر دسترسی؛ Bearer' }) accessToken!: string;
  @ApiProperty({ description: 'توکن تازه‌سازی یک‌بارمصرف؛ پس از چرخش جایگزین شود.' })
  refreshToken!: string;
  @ApiProperty({ enum: ['Bearer'], example: 'Bearer' }) tokenType!: string;
  @ApiProperty({ example: 900, description: 'اعتبار توکن دسترسی به ثانیه' }) expiresIn!: number;
}
export class TokenEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: TokenResponseDto }) data!: TokenResponseDto;
}
export class MeResponseDto {
  @ApiProperty({ enum: ['ADMIN'] }) accountType!: string;
  @ApiProperty({ format: 'uuid' }) personId!: string;
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'علی' }) firstName!: string;
  @ApiProperty({ example: 'رضایی' }) lastName!: string;
  @ApiProperty({ example: '001***5679' }) nationalCode!: string;
  @ApiProperty({ type: String, example: '0912***4567', nullable: true }) phone!: string | null;
  @ApiProperty({ enum: ['ACTIVE'] }) status!: string;
  @ApiProperty({ example: true }) hasPassword!: boolean;
  @ApiProperty({ type: UserRoleSummaryDto }) role!: UserRoleSummaryDto;
  @ApiProperty({ type: [String], example: ['files.upload'] }) permissions!: string[];
  @ApiProperty({ type: UserAvatarDto, nullable: true }) avatar!: UserAvatarDto | null;
}
export class MeEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: MeResponseDto }) data!: MeResponseDto;
}
export class WebsiteMeResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: ['WEBSITE'] }) accountType!: string;
  @ApiProperty({ format: 'uuid' }) personId!: string;
  @ApiProperty() firstName!: string;
  @ApiProperty() lastName!: string;
  @ApiProperty() nationalCode!: string;
  @ApiProperty({ type: String, nullable: true }) phone!: string | null;
  @ApiProperty({ enum: ['ACTIVE'] }) status!: string;
  @ApiProperty() hasPassword!: boolean;
}
export class WebsiteMeEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: WebsiteMeResponseDto }) data!: WebsiteMeResponseDto;
}
