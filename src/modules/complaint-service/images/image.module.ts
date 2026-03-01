import { Module } from '@nestjs/common';
import { ImageRepository } from './image.repository';

@Module({
  imports: [],
  providers: [ImageRepository],
})
export class ImageModule { }
