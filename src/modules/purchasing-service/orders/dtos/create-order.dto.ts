import { ValidateConst } from '@n-constants';
import { ApiProperty, OmitType } from '@nestjs/swagger';
import { PurchasingOrderType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsDefined,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateOrderItemDto {
  @ApiProperty({ example: '1' })
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    itemLineId?: number;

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

  @ApiProperty({ example: 0 })
  @IsNotEmpty()
  @IsNumber()
  @Min(ValidateConst.AMOUNT.min)
    actualPrice: number;

  @ApiProperty({ example: 0 })
  @IsNotEmpty()
  @IsNumber()
    sellingPrice: number;

  @ApiProperty({ example: 1 })
  @IsInt()
  @IsNotEmpty()
  @Min(ValidateConst.AMOUNT.min)
    quantity: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: false,
    // example: ['1', '2'],
  })
    vatId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: false })
    vatName: string;

  @ApiProperty({ example: 0 })
  @Type(() => Number)
  @IsNotEmpty()
  @Min(ValidateConst.VAT_RATE.min)
  @Max(ValidateConst.VAT_RATE.max)
    vatRate: number;

  @IsOptional()
  @IsNumber()
    actualAmount?: number;

  @IsOptional()
  @IsNumber()
    actualPercent?: number;

  @IsOptional()
  @IsNumber()
    discountRate?: number;

  @IsOptional()
  @IsNumber()
    discountAmount?: number;
}

export class CreateOrderItemParams {
  itemLineId?: number;

  productId: number;

  productName: string;

  sku: string;

  uomId: number;

  actualPrice: number;

  sellingPrice: number;

  quantity: number;

  vatId: number;

  vatName: string;

  vatRate: number;

  actualAmount?: number;

  actualPercent?: number;

  discountRate?: number;

  discountAmount?: number;
}

export class CreateOrderDto {
  @IsOptional()
  @IsString()
  @ApiProperty()
    code?: string;

  @IsNotEmpty()
  @IsString()
    name: string;

  @IsOptional()
  @IsString()
  @IsOptional()
    note?: string;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: false,
    // example: ['1', '2'],
  })
    supplierId: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: false,
    // example: ['1', '2'],
  })
    warehouseId: number;

  @IsOptional()
  @IsEnum(PurchasingOrderType)
  @ApiProperty({
    required: false,
    enum: PurchasingOrderType,
  })
    orderType?: PurchasingOrderType;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
  })
    referenceCode?: string;

  @IsOptional()
  @ValidateNested({ each: true })
  @IsDefined()
  @Type(() => CreateOrderItemDto)
  @ApiProperty({ type: [CreateOrderItemDto] })
    items: CreateOrderItemDto[];
}

class ImportOrderItemDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: false,
  })
    index: number;

  @IsNotEmpty()
  @IsString()
    productSku!: string;

  @ApiProperty({ example: '2024-04-09' })
  @IsNotEmpty()
  @IsString()
    productName!: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @IsNotEmpty()
  @Min(ValidateConst.AMOUNT.min)
    quantity: number;

  @ApiProperty({ example: 0 })
  @IsNotEmpty()
  @IsNumber()
  @Min(ValidateConst.AMOUNT.min)
    sellingPrice: number;

  @ApiProperty({ example: 0 })
  @IsNotEmpty()
  @IsNumber()
  @Min(ValidateConst.AMOUNT.min)
    priceAfterDiscount: number;

  @ApiProperty({ example: 0 })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.DISCOUNT_RATE.min)
  @Max(ValidateConst.DISCOUNT_RATE.max)
    discountRate: number;

  @ApiProperty({ example: 0 })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.AMOUNT.min)
    discountAmount: number;
}

export class ImportOrderDto extends OmitType(CreateOrderDto, ['items']) {
  @IsOptional()
  @IsString()
    supplierName?: string;

  @IsOptional()
  @ValidateNested({ each: true })
  @IsDefined()
  @Type(() => ImportOrderItemDto)
  @ApiProperty({ type: [ImportOrderItemDto] })
    items: ImportOrderItemDto[];
}
