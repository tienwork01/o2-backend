import { Module } from '@nestjs/common';
import { VipTypeController } from './vip-types.controller';
import { VipTypeRepository } from './vip-types.repository';
import { VipTypeService } from './vip-types.service';

@Module({
  imports: [],
  controllers: [VipTypeController],
  providers: [VipTypeService, VipTypeRepository],
  exports: [VipTypeRepository],
})
export class VipTypeModule { }
