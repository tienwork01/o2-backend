import { Module } from '@nestjs/common';
import { ComplaintModule } from './complaints/complaints.module';
import { CategoryModule } from './categories/category.module';
import { MessageModule } from './messages/messages.module';
import { InstructionModule } from './instructions/instruction.module';
import { InstructionCompletionModule } from './instruction-completions/instruction-completion.module';
import { ComplaintServiceGrpcController } from './complaint-service-grpc.controller';

@Module({
  imports: [ComplaintModule, CategoryModule, MessageModule, InstructionModule, InstructionCompletionModule],
  providers: [],
  controllers: [ComplaintServiceGrpcController],
  exports: [],
})
export class ComplaintServiceModule { }
