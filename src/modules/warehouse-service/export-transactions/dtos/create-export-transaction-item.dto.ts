import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt, IsNumber, Min,
} from 'class-validator';

export class CreateExportTransactionItemDto {
  @ApiProperty({ required: true })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    itemLineId: number;

  @ApiProperty({ required: true })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    barcodeId: number;

  @ApiProperty({ required: true })
  @IsNumber()
  @Min(0.001)
    quantity: number;
}

export type CreateExportTransactionItemParams = {
  itemLineId: number;
  barcodeId: number;
  quantity: number;
};
