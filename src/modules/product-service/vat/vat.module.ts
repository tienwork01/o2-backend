import { Module } from '@nestjs/common';
import { VatController } from './vat.controller';
import { VatRepository } from './vat.repository';
import { VatService } from './vat.service';

@Module({
  controllers: [VatController],
  providers: [VatService, VatRepository],
  imports: [],
  exports: [VatService, VatRepository],
})
export class VatModule {}
