import {
  IsNotEmpty, IsString,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateImageDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    url: string;
}

export type CreateImageParams = {
  url: string;
};
