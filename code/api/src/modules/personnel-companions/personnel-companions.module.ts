import { Module } from '@nestjs/common';
import { PersonsModule } from '@modules/persons/persons.module';
import { PersonnelCompanionsController } from './personnel-companions.controller';
import { PersonnelCompanionsService } from './personnel-companions.service';
@Module({
  imports: [PersonsModule],
  controllers: [PersonnelCompanionsController],
  providers: [PersonnelCompanionsService],
  exports: [PersonnelCompanionsService],
})
export class PersonnelCompanionsModule {}
