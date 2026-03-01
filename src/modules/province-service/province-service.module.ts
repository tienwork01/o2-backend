import { Module } from '@nestjs/common';
import { ProvinceV2Controller } from './province-v2.controller';
import { ProvinceController } from './province.controller';

@Module({
  controllers: [ProvinceController, ProvinceV2Controller],
  imports: [],
})
export class ProvinceServiceModule { }
