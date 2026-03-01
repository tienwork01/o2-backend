import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty, IsString, IsInt, IsNumber, Min, IsOptional,
} from 'class-validator';
import { ValidateConst } from '@n-constants';

export class CreateExportRequestItemDto {
  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    platformId: number;

  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    lineItemId: number;

  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    productId: number;

  @ApiProperty({ example: 'Product 1' })
  @IsNotEmpty()
  @IsString()
    productName: string;

  @ApiProperty({ example: 'SKU-1' })
  @IsNotEmpty()
  @IsString()
    sku: string;

  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    uomId: number;

  @ApiProperty({ example: 'ampere' })
  @IsNotEmpty()
  @IsString()
    uomName: string;

  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsNumber()
  @Min(0.001)
    requestedQuantity: number;

  @ApiProperty({ example: 0, required: false })
  @IsNumber()
  @IsOptional()
  @Min(0)
    exportedQuantity: number;

  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    creatorId: number;

  @ApiProperty({ example: 'Admin' })
  @IsNotEmpty()
  @IsString()
    creatorName: string;
}
