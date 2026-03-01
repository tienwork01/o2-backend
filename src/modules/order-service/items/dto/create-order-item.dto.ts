import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty, IsString, IsOptional, IsInt, Min, Max,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateOrderItemDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsInt()
    orderId: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsInt()
    itemLineId: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
    productId: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
    productName: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
    sku: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsInt()
    uomId: number;

  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
    priceId: number;

  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
    originalPrice: number;

  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
    sellingPrice: number;

  @ApiProperty({ example: 0 })
  @Type(() => Number)
  @Min(0)
  @Max(100)
    discountRate: number;

  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
    discountAmount: number;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(0)
    quantity: number;

  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
    returnedQuantity: number;

  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
    morningUsage: number;

  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
    lunchUsage: number;

  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
    afternoonUsage: number;

  @ApiProperty({ example: 0 })
  @IsInt()
  @Min(0)
    dinnerUsage: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
    note?: string;

  @ApiProperty({ example: 0 })
  @Type(() => Number)
  @Min(0)
  @Max(100)
    vatRate: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
    vatName?: string;
}
