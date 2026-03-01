import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { ProductServiceConsumableFormula } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class UpdateConsumableTypeDto {
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value.trim())
  @ApiProperty({ example: 'Trung tam 5F' })
    name: string;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ example: 1 })
    consumerUnitId: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @Min(ValidateConst.QUANTITY.min)
  @ApiProperty({ example: 1 })
    quantityPerCustomer: number;

  @IsOptional()
  @IsEnum(ProductServiceConsumableFormula)
  @ApiProperty({ example: ProductServiceConsumableFormula.SUM, enum: ProductServiceConsumableFormula })
    formula: ProductServiceConsumableFormula;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
    isActive: boolean;
}
