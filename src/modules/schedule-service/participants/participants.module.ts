import { Module } from '@nestjs/common';
import { ParticipantsRepository } from './participants.repository';

@Module({
  imports: [],
  providers: [ParticipantsRepository],
})
export class ParticipantsModule {}
