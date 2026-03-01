import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt, IsNotEmpty, Min,
} from 'class-validator';

export class FilterMobileAvailableDatesDto {
  @IsNotEmpty()
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    description: 'User ID',
    example: 1,
  })
    staffId: number;
}
