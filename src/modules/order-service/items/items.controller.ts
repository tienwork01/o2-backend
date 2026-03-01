import { Controller } from '@nestjs/common';
import { ItemService } from './items.service';

@Controller('items')
export class ItemController {
  constructor(private readonly itemService: ItemService) {}
}
