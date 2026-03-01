import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt, IsNotEmpty, IsNumber,
  Min,
} from 'class-validator';

export class CreateZoneTransferBarcodeDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    barcodeId: number;

  @IsNotEmpty()
  @IsNumber()
  @Min(0.001)
  @ApiProperty({
    required: true,
    type: Number,
  })
    quantity: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    itemLineId: number;
}

export type CreateZoneTransferBarcodeParams = {
  barcodeId: number;
  quantity: number;
  itemLineId: number;
};
