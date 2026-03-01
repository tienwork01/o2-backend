import { Module } from '@nestjs/common';
import { StatusController } from './status.controller';
import { StatusRepository } from './status.repository';
import { StatusService } from './status.service';

@Module({
  imports: [],
  providers: [StatusRepository, StatusService],
  controllers: [StatusController],
  exports: [StatusRepository, StatusService],
})
export class StatusModule { }
