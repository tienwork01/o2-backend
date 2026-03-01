import {
  IsInt, IsNotEmpty, IsNumber, IsString, Min,
} from 'class-validator';
import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';

export class CreateImportRequestItemDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    productId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    required: true,
  })
    productName: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    required: true,
  })
    sku: string;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    uomId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    required: true,
  })
    uomName: string;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    lineItemId: number;

  @IsNotEmpty()
  @IsNumber()
  @Min(0.001)
  @ApiProperty({
    required: true,
    type: Number,
  })
    requestedQuantity: number;
}

export type CreateImportRequestItemParams = {
  productId: number;
  productName: string;
  sku: string;
  uomId: number;
  uomName: string,
  lineItemId: number;
  requestedQuantity: number;
};
