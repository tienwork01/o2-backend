import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { QueueModule } from '../queues/queue.module';
import { VisitModule } from '../visits/visit.module';
import { ReviewController } from './review.controller';
import { ReviewRepository } from './review.repository';
import { ReviewService } from './review.service';

@Module({
  imports: [
    VisitModule,
    QueueModule,
    ClientsModule.registerAsync([
      {
        name: 'COMPLAINT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('complaint-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [ReviewController],
  providers: [ReviewService, ReviewRepository],
  exports: [ReviewRepository],
})
export class ReviewModule { }
