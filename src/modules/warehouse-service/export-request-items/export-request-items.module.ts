import { Module } from '@nestjs/common';
import { ExportRequestItemRepository } from './export-request-items.repository';
import { ExportRequestItemService } from './export-request-items.service';

@Module({
  imports: [],
  providers: [ExportRequestItemService, ExportRequestItemRepository],
  exports: [ExportRequestItemRepository],
})
export class ExportRequestItemModule { }
