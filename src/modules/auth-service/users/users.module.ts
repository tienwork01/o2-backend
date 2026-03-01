import { InjectTokens } from '@n-constants/inject-token.constant';
import { CategoriesRepository } from '@n-modules/auth-service/categories/categories.repository';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { grpcClientOptions } from '../../../grpc-client.options';
import { FeatureFlagsModule } from '../../shared-service/feature-flags/feature-flags.module';
import { RolesRepository } from '../roles/roles.repository';
import { UsersController } from './users.controller';
import { UsersRepository } from './users.repository';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController],
  providers: [
    UsersService,
    UsersRepository,
    RolesRepository,
    CategoriesRepository,
  ],
  imports: [
    FeatureFlagsModule,
    ClientsModule.registerAsync({
      clients: [
        {
          name: InjectTokens.AUTH_SERVICE,
          inject: [ConfigService],
          useFactory: async (configService: ConfigService) => ({
            transport: Transport.REDIS,
            options: {
              host: configService.get<string>('redis.host'),
              port: configService.get<number>('redis.port'),
              retryAttempts: 5,
              retryDelay: 1000,
            },
          }),
        },
      ],
    }),
    ClientsModule.registerAsync([
      {
        name: 'CLINIC_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('clinic-services.proto') }),
        inject: [],
      },
      {
        name: 'INTEGRATION_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('integration-services.proto') }),
        inject: [],
      },
      {
        name: 'NOTIFICATION_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('notification-services.proto') }),
        inject: [],
      },
    ]),
  ],
  exports: [UsersService, UsersRepository],
})
export class UsersModule { }
