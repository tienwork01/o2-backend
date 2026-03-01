import { Module } from '@nestjs/common';
import { QueueStaffController } from './queue-staff.controller';
import { QueueStaffRepository } from './queue-staff.repository';
import { QueueStaffService } from './queue-staff.service';

@Module({
  imports: [],
  providers: [QueueStaffRepository, QueueStaffService],
  exports: [QueueStaffRepository, QueueStaffService],
  controllers: [QueueStaffController],
})
export class QueueStaffModule { }
