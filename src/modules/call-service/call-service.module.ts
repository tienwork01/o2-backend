import { Module } from '@nestjs/common';
import { CategoryModule } from './categories/category.module';
import { CallResultModule } from './call-results/call-result.module';
import { AssignedTitleModule } from './assigned-titles/assigned-title.module';
import { CallTaskModule } from './call-tasks/call-task.module';
import { CallLogModule } from './call-logs/call-log.module';
import { CaresoftModule } from './caresoft/caresoft.module';
import { ForceUpdateLogModule } from './force-update-logs/force-update-log.module';

@Module({
  imports: [CategoryModule, CallResultModule, AssignedTitleModule, CallTaskModule, CallLogModule, CaresoftModule, ForceUpdateLogModule],
  providers: [],
  controllers: [],
  exports: [],
})
export class CallServiceModule { }
