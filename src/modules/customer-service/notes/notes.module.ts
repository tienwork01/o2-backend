import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { CustomersModule } from '../customers/customers.module';
import { NotesController } from './notes.controller';
import { NotesRepository } from './notes.repository';
import { NotesService } from './notes.service';

@Module({
  imports: [CustomersModule, CategoriesModule],
  providers: [NotesService, NotesRepository],
  controllers: [NotesController],
  exports: [NotesService, NotesRepository],
})
export class NotesModule { }
