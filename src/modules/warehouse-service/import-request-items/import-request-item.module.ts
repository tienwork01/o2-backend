import { Module } from '@nestjs/common';
import { ImportRequestItemRepository } from './import-request-item.repository';
import { ImportRequestItemService } from './import-request-item.service';

@Module({
  imports: [],
  providers: [ImportRequestItemService, ImportRequestItemRepository],
  exports: [ImportRequestItemRepository],
})
export class ImportRequestItemModule { }
