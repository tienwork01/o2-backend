import { Module } from '@nestjs/common';
import { WarehouseTransferItemRepository } from './warehouse-transfer-item.service';

@Module({
  providers: [WarehouseTransferItemRepository],
  exports: [WarehouseTransferItemRepository],
  controllers: [],
  imports: [],
})
export class WarehouseTransferItemModule {}
