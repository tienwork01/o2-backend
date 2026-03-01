import { Module } from '@nestjs/common';
import { VisitedImageRepository } from './image.repository';

@Module({
  imports: [],
  providers: [VisitedImageRepository],
  exports: [VisitedImageRepository],
})
export class VisitedImageModule { }
