import { CustomersModule } from '@n-modules/customer-service/customers/customers.module';
import { Module } from '@nestjs/common';
import { ImportantNoteController } from './important-notes.controller';
import { ImportantNoteRepository } from './important-notes.repository';
import { ImportantNoteService } from './important-notes.service';

@Module({
  imports: [CustomersModule],
  controllers: [ImportantNoteController],
  providers: [ImportantNoteService, ImportantNoteRepository],
  exports: [ImportantNoteRepository],
})
export class ImportantNoteModule { }
