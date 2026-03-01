import { Module } from '@nestjs/common';
import { ImportTransactionItemRepository } from './import-transaction-item.repository';

@Module({
  imports: [],
  providers: [ImportTransactionItemRepository],
  exports: [ImportTransactionItemRepository],
})
export class ImportTransactionItemModule {}
