import { Module } from '@nestjs/common';
import { PaymentController } from './payments.controller';
import { PaymentRepository } from './payments.repository';
import { PaymentService } from './payments.service';

@Module({
  imports: [],
  controllers: [PaymentController],
  providers: [PaymentService, PaymentRepository],
  exports: [PaymentRepository],
})
export class PaymentModule {}
