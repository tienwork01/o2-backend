import { ValidateConst } from '@n-constants/validation.constant';
import { ApiProperty } from '@nestjs/swagger';
import { VisitType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  Min,
} from 'class-validator';

export class UpdateProductServiceVisitTypeDto {
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    productServiceId: number;

  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    branchId: number;

  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    titleId: number;

  @IsNumber()
  @Type(() => Number)
  @Min(0)
  @ApiProperty({ required: true, example: 1 })
    quantity: number;

  @IsEnum(VisitType)
  @IsNotEmpty()
  @ApiProperty({ required: true, enum: VisitType })
    visitType: VisitType;
}
