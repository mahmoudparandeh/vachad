import { Module } from '@nestjs/common';

import { AuthModule } from '@modules/auth/auth.module';
import { FilesModule } from '@modules/files/files.module';
import { UploadModule } from '@modules/files/upload.module';
import { RbacModule } from '@modules/rbac/rbac.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [AuthModule, FilesModule, UploadModule, RbacModule],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
