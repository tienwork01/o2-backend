import { Module } from '@nestjs/common';
import { PermissionsRepository } from '../permissions/permissions.repository';
import { UsersRepository } from '../users/users.repository';
import { RolesController } from './roles.controller';
import { RolesRepository } from './roles.repository';
import { RolesService } from './roles.service';

@Module({
  controllers: [RolesController],
  providers: [RolesService, RolesRepository, UsersRepository, PermissionsRepository],
  imports: [],
  exports: [RolesService],
})
export class RolesModule { }
