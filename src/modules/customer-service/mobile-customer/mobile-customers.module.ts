import { RedisOptions } from '@n-configs/module-configs';
import { GRPC_NAME } from '@n-constants/grpc.constants';
import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { NotificationPreferenceModule } from '../notification-preferences/notification-preference.module';
import { MobileCustomersController } from './mobile-customers.controller';
import { MobileCustomerRepository } from './mobile-customers.repository';
import { MobileCustomersService } from './mobile-customers.service';
import { MobileRefreshTokensService } from './mobile-refresh-tokens.service';

@Module({
  imports: [
    ConfigModule,
    NotificationPreferenceModule,
    CacheModule.registerAsync(RedisOptions),
    ClientsModule.registerAsync([
      {
        name: GRPC_NAME.NOTIFICATION_SERVICE,
        useFactory: () => ({ ...grpcClientOptions('notification-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [MobileCustomersController],
  providers: [
    MobileCustomersService,
    MobileRefreshTokensService,
    MobileCustomerRepository,
  ],
  exports: [MobileCustomersService, MobileRefreshTokensService],
})
export class MobileCustomersModule {}
