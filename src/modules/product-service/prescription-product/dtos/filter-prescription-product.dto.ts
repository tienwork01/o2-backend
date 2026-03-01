import { ValidateConst } from '@n-constants';
import { TransformToAnyArray, TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { ProductGroup } from '@prisma/client';
import {
  IsString, IsOptional, Min, IsInt, IsArray, IsBoolean,
  IsEnum,
  IsNotEmpty,
} from 'class-validator';

export class FilterPrescriptionProductDto extends PaginationParamsDto {
  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
  })
    search?: string;

  @TransformToArrayOfNumbers()
  @IsArray()
  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
  })
    productTypeIds?: number[];

  @IsOptional()
  @IsBoolean()
  @TransformToBoolean()
  @ApiProperty({ required: false, example: true })
    isActive?: boolean;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @TransformToArrayOfNumbers()
  @ApiProperty({
    required: false,
    type: [Number],
  })
    branchIds?: number[];

  @IsNotEmpty()
  @TransformToAnyArray()
  @IsArray()
  @IsEnum(ProductGroup, { each: true })
  @ApiProperty({ required: false, enum: ProductGroup, isArray: true })
    productGroups: ProductGroup[];

  @IsNotEmpty()
  @IsEnum(['PRODUCT', 'SERVICE'])
  @ApiProperty({
    required: true,
    enum: ['PRODUCT', 'SERVICE'],
  })
    productCategory: 'PRODUCT' | 'SERVICE';
}
