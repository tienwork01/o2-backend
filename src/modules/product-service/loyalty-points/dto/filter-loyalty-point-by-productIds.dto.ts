import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray, IsInt,
  Min,
} from 'class-validator';

import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { Transform } from 'class-transformer';

export class FilterLoyaltyPointByProductIdsDto {
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: true,
  })
    productIds?: number[];

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
  })
    tierId: number;
}

export type FilterLoyaltyPointByProductIdsParams = {
  productIds?: number[];
  tierId: number;
};
