import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty, IsString, IsInt, Min, Max,
  ValidateNested,
  IsOptional,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ValidateConst } from '@n-constants';
import { ProductGroup } from '@prisma/client';
import { CreateOrderBarcodeDto } from './create-order-barcode.dto';

export class CreateOrderItemComponentOptionDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    productId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    productName: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    sku: string;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    quantity: number;
}

export class CreateOrderItemComponentDto {
  @IsNotEmpty()
  @IsInt()
  @ApiProperty({ required: true })
    selectedIndex: number;

  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemComponentOptionDto)
  @ApiProperty({ required: true, type: [CreateOrderItemComponentOptionDto] })
    options: CreateOrderItemComponentOptionDto[];
}

export class CreateOrderItemDto {
  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    itemLineId: number;

  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    productId: number;

  @ApiProperty({ example: 'Product 1' })
  @IsNotEmpty()
  @IsString()
    productName: string;

  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    productTypeId: number;

  @ApiProperty({ example: 'ProductType 1' })
  @IsNotEmpty()
  @IsString()
    productTypeName: string;

  @ApiProperty({ example: 'SERVICE' })
  @IsNotEmpty()
  @IsString()
    productGroup: ProductGroup;

  @ApiProperty({ example: 'SKU-1' })
  @IsNotEmpty()
  @IsString()
    sku: string;

  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    uomId: number;

  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    priceId: number;

  @ApiProperty({ example: 0 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.AMOUNT.min)
    originalPrice: number;

  @ApiProperty({ example: 0 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.AMOUNT.min)
    sellingPrice: number;

  @ApiProperty({ example: 0 })
  @IsNotEmpty()
  @Type(() => Number)
  @Min(ValidateConst.DISCOUNT_RATE.min)
  @Max(ValidateConst.DISCOUNT_RATE.max)
    discountRate: number;

  @ApiProperty({ example: 0 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.AMOUNT.min)
    discountAmount: number;

  @ApiProperty({ example: 0 })
  @IsInt()
  @IsNotEmpty()
  @Min(ValidateConst.AMOUNT.min)
    soldQuantity: number;

  @ApiProperty({ example: 0 })
  @IsInt()
  @IsNotEmpty()
  @Min(ValidateConst.AMOUNT.min)
    returnedQuantity: number;

  @ApiProperty({ example: 1 })
  @IsInt()
  @IsNotEmpty()
  @Min(ValidateConst.AMOUNT.min)
    quantity: number;

  @ApiProperty({ example: 0 })
  @IsInt()
  @IsNotEmpty()
  @Min(ValidateConst.AMOUNT.min)
    prescriptionQuantity: number;

  @ApiProperty({ example: 0 })
  @IsInt()
  @IsOptional()
  @Min(ValidateConst.AMOUNT.min)
    refundAmount?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    morningDosage?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    noonDosage?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    afternoonDosage?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    eveningDosage?: string;

  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    consultorId?: number;

  @IsString()
  @ApiProperty({ required: false })
    consultorName: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    usageInstructions?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    doctorNotes?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    adviceNurse?: string;

  @ApiProperty({ example: 0 })
  @Type(() => Number)
  @IsNotEmpty()
  @Min(ValidateConst.VAT_RATE.min)
  @Max(ValidateConst.VAT_RATE.max)
    vatRate: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
    vatName?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemComponentDto)
  @ApiProperty({
    required: false,
    type: [CreateOrderItemComponentDto],
    example: [{
      selectedIndex: 0,
      options: [{
        productId: 1,
        productName: 'Product 1',
        sku: 'SKU1',
        quantity: 1,
      }],
    }],
  })
    components?: CreateOrderItemComponentDto[];
}

export class CreateOrderItemWithPromotionsDto extends CreateOrderItemDto {
  @ApiProperty({ example: 0 })
  @Type(() => Number)
  @IsOptional()
  @Min(ValidateConst.AMOUNT.min)
    voucherAmount?: number;
}

export class CreateOrderItemWithBarcodesDto extends CreateOrderItemDto {
  @Type(() => CreateOrderBarcodeDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [CreateOrderBarcodeDto] })
    itemBarcodes: CreateOrderBarcodeDto[];
}

export class CreateOrderItemWithPromotionsAndBarcodesDto extends CreateOrderItemWithPromotionsDto {
  @Type(() => CreateOrderBarcodeDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [CreateOrderBarcodeDto] })
    itemBarcodes: CreateOrderBarcodeDto[];
}
