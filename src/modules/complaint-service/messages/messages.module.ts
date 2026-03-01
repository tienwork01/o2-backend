import { Module } from '@nestjs/common';
import { CategoryModule } from '../categories/category.module';
import { ComplaintModule } from '../complaints/complaints.module';
import { MessagesController } from './messages.controller';
import { MessagesRepository } from './messages.respository';
import { MessagesService } from './messages.service';

@Module({
  imports: [
    CategoryModule,
    ComplaintModule,
  ],
  controllers: [MessagesController],
  providers: [MessagesService, MessagesRepository],
  exports: [MessagesRepository],
})
export class MessageModule { }
