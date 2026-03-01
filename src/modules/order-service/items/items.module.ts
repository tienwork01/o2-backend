import { Module } from '@nestjs/common';
import { ItemController } from './items.controller';
import { ItemRepository } from './items.repository';
import { ItemService } from './items.service';

@Module({
  imports: [],
  controllers: [ItemController],
  providers: [ItemService, ItemRepository],
  exports: [ItemRepository],
})
export class ItemModule { }
