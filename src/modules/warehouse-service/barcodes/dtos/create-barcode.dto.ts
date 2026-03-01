import { ValidateConst } from '@n-constants';
import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt, IsNotEmpty, IsString, Min,
} from 'class-validator';
import { TransformRemark } from '@n-decorators';

export class CreateBarcodeDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    example: 1,
    required: true,
    type: Number,
  })
    productId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    example: 'Product Name',
    required: true,
  })
    productName: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    example: 'SKU',
    required: true,
  })
    sku: string;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    example: 1,
    required: true,
    type: Number,
  })
    uomId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    example: 'Uom Name',
    required: true,
  })
    uomName: string;

  @IsNotEmpty()
  @IsString()
  @TransformRemark()
  // @IsAlphaNumericString()
  @ApiProperty({
    example: '643719',
    required: true,
  })
    lotNumber: string;

  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: true,
    type: Date,
  })
    mfgDate: Date;

  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: true,
    type: Date,
  })
    expDate: Date;

  // Change request CLN-5869
  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    required: true,
    type: String,
  })
    barcode: string;
}

export class CreateBarcodeParams {
  productId: number;

  productName: string;

  sku: string;

  uomId: number;

  uomName: string;

  lotNumber: string;

  mfgDate: Date;

  expDate: Date;

  barcode: string;
}
