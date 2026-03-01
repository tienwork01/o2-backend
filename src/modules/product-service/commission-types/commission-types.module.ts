import { Module } from '@nestjs/common';
import { CommissionTypeController } from './commission-types.controller';
import { CommissionTypeRepository } from './commission-types.repository';
import { CommissionTypeService } from './commission-types.service';

@Module({
  imports: [],
  providers: [CommissionTypeService, CommissionTypeRepository],
  exports: [CommissionTypeService, CommissionTypeRepository],
  controllers: [CommissionTypeController],
})
export class CommissionTypeModule { }
