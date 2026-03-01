import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { RolesModule } from './roles/roles.module';
import { UsersModule } from './users/users.module';
import { PermissionsModule } from './permissions/permissions.module';
import { PlatformModule } from './platform/platform.module';
import { AuthServiceGrpcController } from './auth-service-grpc.controller';
import { SignaturesModule } from './signatures/signatures.module';
import { MobileUsersModule } from './mobile-users/mobile-users.module';

@Module({
  imports: [AuthModule, RolesModule, UsersModule, PermissionsModule, PlatformModule, SignaturesModule, MobileUsersModule],
  providers: [],
  controllers: [AuthServiceGrpcController],
  exports: [],
})
export class AuthServiceModule {}
