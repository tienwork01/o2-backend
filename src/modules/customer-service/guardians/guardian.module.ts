import { Module } from '@nestjs/common';
import { GuardianRepository } from './guardian.repository';
import { GuardianService } from './guardian.service';

@Module({
  imports: [],
  providers: [GuardianService, GuardianRepository],
  exports: [GuardianService],
})
export class GuardianModule { }
