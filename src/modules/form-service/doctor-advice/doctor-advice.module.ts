import { Module } from '@nestjs/common';
import { DoctorAdviceController } from './doctor-advice.controller';
import { DoctorAdviceRepository } from './doctor-advice.repository';
import { DoctorAdviceService } from './doctor-advice.service';

@Module({
  imports: [],
  controllers: [DoctorAdviceController],
  providers: [DoctorAdviceService, DoctorAdviceRepository],
  exports: [DoctorAdviceService, DoctorAdviceRepository],
})
export class DoctorAdviceModule { }
