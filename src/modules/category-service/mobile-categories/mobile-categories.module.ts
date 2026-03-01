import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';

import { InjectTokens } from '@n-constants/inject-token.constant';
import { ConfigService } from '@nestjs/config';
import { MobileCategoriesController } from './mobile-categories.controller';
import { MobileCategoriesRepository } from './mobile-categories.repository';
import { MobileCategoriesService } from './mobile-categories.service';

@Module({
  controllers: [MobileCategoriesController],
  providers: [MobileCategoriesService, MobileCategoriesRepository],
  imports: [ClientsModule.registerAsync({
    clients: [
      {
        name: InjectTokens.CATEGORY_SERVICE,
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
  })],
})
export class MobileCategoriesModule {}
