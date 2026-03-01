import { Module } from '@nestjs/common';
import { RequestedStaffRepository } from './requested-staff.repository';
import { RequestedStaffService } from './requested-staff.service';

@Module({
  imports: [],
  providers: [RequestedStaffService, RequestedStaffRepository],
  exports: [RequestedStaffService, RequestedStaffRepository],
})
export class RequestedStaffModule { }
