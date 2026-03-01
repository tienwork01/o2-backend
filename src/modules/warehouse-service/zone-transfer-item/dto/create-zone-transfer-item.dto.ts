import {
  IsInt, IsNotEmpty, IsString, Min,
  ValidateNested,
} from 'class-validator';
import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { CreateZoneTransferBarcodeDto, type CreateZoneTransferBarcodeParams } from '../../zone-transfer-barcode/dto/create-zone-transfer-barcode.dto';

export class CreateZoneTransferItemDto {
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
    itemLineId: number;

  @Type(() => CreateZoneTransferBarcodeDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [CreateZoneTransferBarcodeDto] })
    barcodes: CreateZoneTransferBarcodeDto[];
}

export type CreateZoneTransferItemParams = {
  productId: number;
  productName: string;
  sku: string;
  uomId: number;
  uomName: string;
  itemLineId: number;
  barcodes: CreateZoneTransferBarcodeParams[];
};
