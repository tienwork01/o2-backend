import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';

import { RedisOptions } from '@n-configs/module-configs';

import { CategoriesModule } from '../categories/categories.module';
import { CategoriesRepository } from '../categories/categories.repository';
import { RolesModule } from '../roles/roles.module';
import { RolesRepository } from '../roles/roles.repository';
import { UsersModule } from '../users/users.module';
import { UsersRepository } from '../users/users.repository';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { RefreshTokensService } from './refresh-tokens.service';

@Module({
  imports: [
    UsersModule,
    RolesModule,
    CategoriesModule,
    PassportModule,
    CacheModule.registerAsync(RedisOptions),
  ],
  providers: [
    AuthService,
    UsersRepository,
    RolesRepository,
    CategoriesRepository,
    RefreshTokensService,
  ],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule { }
