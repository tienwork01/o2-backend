/* eslint-disable import/no-cycle */
import { Module, forwardRef } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CategoriesModule } from '../categories/categories.module';
import { ExportRequestsModule } from '../export-requests/export-requests.module';
import { WarehouseTransferItemModule } from '../warehouse-transfer-item/warehouse-transfer-item.module';
import { WarehouseTransferController } from './warehouse-transfer.controller';
import { WarehouseTransferRepository } from './warehouse-transfer.repository';
import { WarehouseTransferService } from './warehouse-transfer.service';

@Module({
  imports: [
    CategoriesModule,
    WarehouseTransferItemModule,
    forwardRef(() => ExportRequestsModule),
    ClientsModule.registerAsync([
      {
        name: 'PRODUCT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('product-services.proto') }),
        inject: [],
      },
    ]),
  ],
  providers: [WarehouseTransferService, WarehouseTransferRepository],
  controllers: [WarehouseTransferController],
  exports: [WarehouseTransferService, WarehouseTransferRepository],
})
export class WarehouseTransferModule { }
