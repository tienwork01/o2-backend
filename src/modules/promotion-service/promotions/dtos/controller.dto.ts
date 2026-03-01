import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { PromotionType } from '@prisma/client';
import {
  ArrayNotEmpty,
  IsEmpty, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { Service } from './service.dto';

export namespace Controller {
  export class GetPromotionBenefitsParams extends PaginationParamsDto {
    @IsOptional()
    @Transform(({ value }) => Number(value))
    @IsInt()
    @Min(1)
    @ApiProperty({ example: 1 })
      productId?: number;
  }
  export class GetPromotionBenefitsData {
    @ApiProperty({ example: 1 })
      platformId: number;

    @ApiProperty({ example: 1 })
      promotionId: number;

    @ApiProperty({ example: 1, enum: PromotionType })
      promotionType: PromotionType;

    @ApiProperty({ example: 'PROMOTION' })
      promotionCode: string;

    @ApiProperty({ description: 'List of promotion benefits' })
      benefits: GetPromotionBenefitsDataBenefits;

    @ApiProperty({ example: 1 })
      total: number;

    @ApiProperty({ example: 1 })
      page: number;

    @ApiProperty({ example: 1 })
      pageSize: number;
  }

  export type GetPromotionBenefitsDataBenefits = Service.GetPromotionBenefitsDataBenefits;

  export class ImportPromotionBenefitDataItemsQuantityDiscountRequest {
    @IsNotEmpty()
    @ArrayNotEmpty()
      items: ImportPromotionBenefitDataItemsQuantityDiscountRequestItem[];
  }

  export class ImportPromotionBenefitDataItemsQuantityDiscountRequestItem {
    @IsString()
    @IsNotEmpty()
    @ApiProperty({ example: 'SKU' })
      sku: string;

    @IsString()
    @ApiProperty({ example: 'SKU name' })
      skuName: string | null;

    @IsNotEmpty()
    @IsInt()
    @Min(0)
    @ApiProperty({ example: 1 })
      minQuantity: number;

    @IsEmpty()
    @IsInt()
    @Min(0)
    @ApiProperty({ example: 1 })
      maxQuantity: number | null;

    @IsNotEmpty()
    @IsString()
    @ApiProperty({ example: '%', enum: ['VND', '%'] })
      unitDiscount: string;

    @IsNotEmpty()
    @IsNumber()
    @Min(0)
    @ApiProperty({ example: 1 })
      discountAmount: number;
  }
}
