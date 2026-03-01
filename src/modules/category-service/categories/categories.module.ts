import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { HttpModule } from '@nestjs/axios';

import { InjectTokens } from '@n-constants/inject-token.constant';
import { ConfigService } from '@nestjs/config';
import { CategoriesController } from './categories.controller';
import { CategoriesRepository } from './categories.repository';
import { CategoriesService } from './categories.service';

@Module({
  controllers: [CategoriesController],
  providers: [CategoriesService, CategoriesRepository],
  imports: [
    HttpModule,
    ClientsModule.registerAsync({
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
  exports: [CategoriesRepository],
})
export class CategoriesModule { }
