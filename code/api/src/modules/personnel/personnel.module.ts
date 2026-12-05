import { Module } from '@nestjs/common';
import { PersonsModule } from '@modules/persons/persons.module';
import { PersonnelService } from './personnel.service';
@Module({ imports: [PersonsModule], providers: [PersonnelService], exports: [PersonnelService] })
export class PersonnelModule {}
