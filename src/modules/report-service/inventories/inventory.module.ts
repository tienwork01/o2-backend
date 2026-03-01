import { Module } from '@nestjs/common';
import { PrismaModule } from '@n-database/prisma/prisma.module';
import { ClientsModule } from '@nestjs/microservices';
import { InventoryRepository } from './inventory.repository';
import { InventoryService } from './inventory.service';
import { InventoryController } from './inventory.controller';
import { grpcClientOptions } from '../../../grpc-client.options';
import { SharedServiceModule } from '../../shared-service/shared.module';

@Module({
  imports: [
    PrismaModule,
    SharedServiceModule,
    ClientsModule.registerAsync([
      {
        name: 'PRODUCT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions }),
        inject: [],
      },
    ]),
  ],
  controllers: [InventoryController],
  providers: [
    InventoryService,
    InventoryRepository,
  ],
  exports: [InventoryService, InventoryRepository],
})
export class InventoryModule { }
