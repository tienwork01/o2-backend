import { Module } from '@nestjs/common';
import { ClinicServiceComplaintRepository } from './complaint.repository';

@Module({
  imports: [],
  providers: [ClinicServiceComplaintRepository],
  exports: [ClinicServiceComplaintRepository],
})
export class ClinicServiceComplaintModule { }
