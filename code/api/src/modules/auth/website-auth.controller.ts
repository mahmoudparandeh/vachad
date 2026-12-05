import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthContext, type AccountType } from './account-context';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { AuthenticatedOnly } from '@common/decorators/require-permissions.decorator';
import type { AccountPrincipal } from '@common/interfaces/authenticated-user.interface';
import { WebsiteMeEnvelopeDto } from './dto/auth-response.dto';

@ApiTags('احراز هویت وب‌سایت')
@Controller('website/auth')
@AuthContext('WEBSITE')
export class WebsiteAuthController extends AuthController {
  protected override readonly accountType: AccountType = 'WEBSITE';
  constructor(auth: AuthService) {
    super(auth);
  }
  @Get('me')
  @AuthenticatedOnly()
  @ApiBearerAuth('access-token')
  @ApiOkResponse({ type: WebsiteMeEnvelopeDto })
  override me(@CurrentUser() user: AccountPrincipal) {
    return super.me(user);
  }
}
