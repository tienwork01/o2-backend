import { Module } from '@nestjs/common';
import { InstructionController } from './instruction.controller';
import { InstructionRepository } from './instruction.repository';
import { InstructionService } from './instruction.service';

@Module({
  imports: [],
  controllers: [InstructionController],
  providers: [InstructionService, InstructionRepository],
  exports: [InstructionService, InstructionRepository],
})
export class InstructionModule {}
