import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CallNoteController } from './call-notes.controller';
import { CallNoteRepository } from './call-notes.repository';
import { CallNoteService } from './call-notes.service';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
    ]),
  ],
  providers: [CallNoteService, CallNoteRepository],
  controllers: [CallNoteController],
  exports: [CallNoteRepository],
})
export class CallNoteModule { }
