import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsString,
} from 'class-validator';
import { ImageType } from '@prisma/client';

export class CreateVisitedImageDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    url: string;

  @IsNotEmpty()
  @IsEnum(ImageType)
  @ApiProperty({ required: true, enum: ImageType })
    type: ImageType;
}

export type CreateVisitedImageParams = {
  url: string;
  type: ImageType;
};
