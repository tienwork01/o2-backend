import { Module } from '@nestjs/common';
import { VisitMovementRepository } from './visit-movement.repository';
import { VisitMovementService } from './visit-movement.service';

@Module({
  imports: [],
  providers: [VisitMovementService, VisitMovementRepository],
  exports: [VisitMovementRepository],
})
export class VisitMovementModule { }
