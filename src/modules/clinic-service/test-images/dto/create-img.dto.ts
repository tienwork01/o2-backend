import { TransformToAnyArray } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';

export class CreateTestImageDto {
  @IsNotEmpty()
  @TransformToAnyArray()
  @ApiProperty({ required: true, isArray: true, default: ['url1', 'url2'] })
    url: string[];
}

export type CreateTestImageParams = {
  url: string[];
};
