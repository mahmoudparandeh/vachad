import { ApiProperty } from '@nestjs/swagger';
import { SuccessEnvelopeDto } from '@common/dto/success-envelope.dto';
import { UserAvatarDto, UserRoleSummaryDto } from '@modules/users/dto/user-response.dto';

export class IdentifyResponseDto {
  @ApiProperty({
    enum: ['FIRST_PASSWORD_SETUP', 'LOGIN'],
    example: 'FIRST_PASSWORD_SETUP',
    description: 'مسیر متناسب با وجود رمز عبور',
  })
  flow!: string;
  @ApiProperty({
    type: [String],
    example: ['OTP'],
    description: 'روش‌های مجاز؛ LOGIN شامل PASSWORD و OTP است.',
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
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'علی' }) firstName!: string;
  @ApiProperty({ example: 'رضایی' }) lastName!: string;
  @ApiProperty({ example: '001***5679' }) nationalCode!: string;
  @ApiProperty({ example: '0912***4567' }) phone!: string;
  @ApiProperty({ enum: ['ACTIVE'] }) status!: string;
  @ApiProperty({ example: true }) hasPassword!: boolean;
  @ApiProperty({ type: UserRoleSummaryDto }) role!: UserRoleSummaryDto;
  @ApiProperty({ type: [String], example: ['files.upload'] }) permissions!: string[];
  @ApiProperty({ type: UserAvatarDto, nullable: true }) avatar!: UserAvatarDto | null;
}
export class MeEnvelopeDto extends SuccessEnvelopeDto {
  @ApiProperty({ type: MeResponseDto }) data!: MeResponseDto;
}
