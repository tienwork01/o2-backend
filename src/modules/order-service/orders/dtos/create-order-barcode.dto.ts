import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty, IsInt, Min,
} from 'class-validator';
import { ValidateConst } from '@n-constants';

export class CreateOrderBarcodeDto {
  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    barcodeId: number;

  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    itemLineId: number;

  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.AMOUNT.min)
    quantity: number;
}
