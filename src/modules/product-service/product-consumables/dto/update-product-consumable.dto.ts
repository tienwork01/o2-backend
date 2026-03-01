import {
  IsInt, IsNotEmpty, Min, IsBoolean,
} from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';
import { ValidateConst } from '@n-constants';

export class UpdateProductConsumableStatusDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    id: number;

  @IsNotEmpty()
  @IsBoolean()
  @ApiProperty({ required: true, example: true })
    isActive: boolean;
}

export type UpdateProductConsumableStatusParams = {
  id: number;
  isActive: boolean;
};
