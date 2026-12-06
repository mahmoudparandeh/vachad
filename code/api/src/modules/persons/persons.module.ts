import { Module } from '@nestjs/common';
import { PersonService } from './person.service';
import { PersonsController } from './persons.controller';
import { RbacModule } from '@modules/rbac/rbac.module';
@Module({
  imports: [RbacModule],
  controllers: [PersonsController],
  providers: [PersonService],
  exports: [PersonService],
})
export class PersonsModule {}
