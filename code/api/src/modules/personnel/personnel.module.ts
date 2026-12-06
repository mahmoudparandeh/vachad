import { Module } from '@nestjs/common';
import { PersonsModule } from '@modules/persons/persons.module';
import { PersonnelService } from './personnel.service';
import { PersonnelController } from './personnel.controller';
@Module({
  imports: [PersonsModule],
  controllers: [PersonnelController],
  providers: [PersonnelService],
  exports: [PersonnelService],
})
export class PersonnelModule {}
