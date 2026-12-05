import { Module } from '@nestjs/common';

import { PermissionResolver } from './permission-resolver.service';
import { PermissionsController } from './permissions.controller';
import { PermissionsService } from './permissions.service';
import { RolesController } from './roles.controller';
import { RolesService } from './roles.service';

@Module({
  controllers: [RolesController, PermissionsController],
  providers: [PermissionResolver, RolesService, PermissionsService],
  exports: [PermissionResolver],
})
export class RbacModule {}
