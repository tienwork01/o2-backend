import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CategoryModule } from '../categories/categories.module';
import { LeadModule } from '../leads/leads.module';
import { LeadNoteController } from './lead-notes.controller';
import { LeadNoteRepository } from './lead-notes.repository';
import { LeadNoteService } from './lead-notes.service';

@Module({
  imports: [
    CategoryModule,
    LeadModule,
    ClientsModule.registerAsync([
      {
        name: 'AUTH_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('auth-services.proto') }),
        inject: [],
      },
    ])],
  providers: [LeadNoteService, LeadNoteRepository],
  controllers: [LeadNoteController],
  exports: [LeadNoteRepository],
})
export class LeadNoteModule { }
