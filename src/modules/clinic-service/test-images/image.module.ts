import { Module } from '@nestjs/common';
import { TestImageRepository } from './image.repository';

@Module({
  imports: [],
  providers: [TestImageRepository],
  exports: [TestImageRepository],
})
export class TestImageModule { }
