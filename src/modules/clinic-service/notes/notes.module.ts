import { Module } from '@nestjs/common';
import { CategoryModule } from '../categories/category.module';
import { VisitModule } from '../visits/visit.module';
import { NoteController } from './notes.controller';
import { NoteRepository } from './notes.repository';
import { NoteService } from './notes.service';

@Module({
  imports: [CategoryModule, VisitModule],
  providers: [NoteService, NoteRepository],
  controllers: [NoteController],
  exports: [NoteRepository],
})
export class NoteModule { }
