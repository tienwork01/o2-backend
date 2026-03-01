import { forwardRef, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from '../../../grpc-client.options';
// eslint-disable-next-line import/no-cycle
import { CaresoftModule } from '../caresoft/caresoft.module';
import { CallLogController } from './call-log.controller';
import { CallLogRepository } from './call-log.repository';
import { CallLogService } from './call-log.service';
// eslint-disable-next-line import/no-cycle
import { CallResultModule } from '../call-results/call-result.module';
import { CallTaskModule } from '../call-tasks/call-task.module';
import { CategoryRepository } from '../categories/category.repository';
// eslint-disable-next-line import/no-cycle
import { CallNoteModule } from '../call-notes/call-notes.module';

@Module({
  imports: [
    forwardRef(() => CaresoftModule),
    forwardRef(() => CallTaskModule),
    CallResultModule,
    forwardRef(() => CallNoteModule),
    ClientsModule.registerAsync([
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [CallLogController],
  providers: [CallLogService, CallLogRepository, CategoryRepository],
  exports: [CallLogRepository],
})
export class CallLogModule { }
