import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDefined,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  Min, ValidateNested,
} from 'class-validator';

export class OrderItem {
  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    productId: number;

  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.QUANTITY.min)
    quantity: number;

  @ApiProperty({ example: 100000 })
  @IsNotEmpty()
  @IsNumber()
  @Min(ValidateConst.AMOUNT.min)
    sellingPrice: number;

  @IsOptional()
  @ApiProperty({ example: 100000, required: false })
  @IsNumber()
  @Min(ValidateConst.AMOUNT.min)
    discountAmount?: number;

  @IsOptional()
  @ApiProperty({ example: 50, required: false })
  @IsNumber()
  @Min(ValidateConst.AMOUNT.min)
    discountRate?: number;
}

export class FindPromotionsForOrderDto {
  @ApiProperty({ example: 123 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    customerId: number;

  @ApiProperty({ example: 1, type: Number })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    branchId: number;

  @ValidateNested()
  @IsDefined()
  @Type(() => OrderItem)
  @ApiProperty({ type: [OrderItem] })
    orderItems: OrderItem[];

  @ApiProperty({ required: true, isArray: true, type: Number })
  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
    oldVoucherIds?: number[];

  @IsOptional()
  @IsNumber()
  @ApiProperty({
    description: 'The id of the order',
  })
    orderId?: number;
}

export class ApplyPromotionsForOrderDto extends FindPromotionsForOrderDto {
  @ApiProperty({ required: true, isArray: true, type: Number })
  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
    promotionIds: number[];

  @ApiProperty({ required: true, isArray: true, type: Number })
  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
    voucherIds: number[];

  // @IsOptional()
  // @IsNumber()
  // @Min(ValidateConst.OBJECT_ID.min)
  // @ApiProperty({ example: 1, required: false })
  //   ambassadorVoucherId?: number;
}
