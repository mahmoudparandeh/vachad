import { Module } from '@nestjs/common';
import { PersonsModule } from '@modules/persons/persons.module';
import { WebsiteUsersService } from './website-users.service';
@Module({
  imports: [PersonsModule],
  providers: [WebsiteUsersService],
  exports: [WebsiteUsersService],
})
export class WebsiteUsersModule {}
