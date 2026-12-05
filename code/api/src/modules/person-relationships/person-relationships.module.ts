import { Module } from '@nestjs/common';
import { PersonsModule } from '@modules/persons/persons.module';
import { PersonRelationshipsService } from './person-relationships.service';
@Module({
  imports: [PersonsModule],
  providers: [PersonRelationshipsService],
  exports: [PersonRelationshipsService],
})
export class PersonRelationshipsModule {}
