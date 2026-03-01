import { Module } from '@nestjs/common';
import { InstructionCompletionController } from './instruction-completion.controller';
import { InstructionCompletionRepository } from './instruction-completion.repository';
import { InstructionCompletionService } from './instruction-completion.service';

@Module({
  imports: [],
  controllers: [InstructionCompletionController],
  providers: [InstructionCompletionService, InstructionCompletionRepository],
  exports: [InstructionCompletionService, InstructionCompletionRepository],
})
export class InstructionCompletionModule { }
