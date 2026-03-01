import { Module } from '@nestjs/common';
import { CallResultController } from './call-result.controller';
import { CallResultRepository } from './call-result.repository';
import { CallResultService } from './call-result.service';

@Module({
  imports: [],
  controllers: [CallResultController],
  providers: [CallResultService, CallResultRepository],
  exports: [CallResultRepository],
})
export class CallResultModule { }
