import {
  IsInt, Max, Min,
} from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';
import { ValidateConst } from '@n-constants/validation.constant';
import { Type } from 'class-transformer';

export class UpdateSlotSettingsDto {
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    branchId: number;

  @IsInt()
  @Type(() => Number)
  @Min(0)
  @Max(6)
  @ApiProperty({ required: true, example: 1 })
    dayFromSunday: number;

  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    productServiceId: number;

  @IsInt()
  @Type(() => Number)
  @ApiProperty({ required: true, example: 1 })
    maxSlot: number;

  @IsInt()
  @Type(() => Number)
  @ApiProperty({ required: true, example: 1 })
    shiftId: number;
}
