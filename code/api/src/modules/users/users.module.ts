import { Module } from '@nestjs/common';

import { AuthModule } from '@modules/auth/auth.module';
import { FilesModule } from '@modules/files/files.module';
import { UploadModule } from '@modules/files/upload.module';
import { RbacModule } from '@modules/rbac/rbac.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { PersonsModule } from '@modules/persons/persons.module';

@Module({
  imports: [AuthModule, FilesModule, UploadModule, RbacModule, PersonsModule],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
