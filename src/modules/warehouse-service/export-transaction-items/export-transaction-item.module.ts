import { Module } from '@nestjs/common';
import { ExportTransactionItemRepository } from './export-transaction-item.repository';

@Module({
  imports: [],
  providers: [ExportTransactionItemRepository],
  exports: [ExportTransactionItemRepository],
})
export class ExportTransactionItemModule { }
