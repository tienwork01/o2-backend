import { ValidateConst } from '@n-constants';
import { IsAlphaNumericString, TransformRemark } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty, IsOptional,
  IsString,
  Length,
  Min,
  ValidateNested,
} from 'class-validator';
import { CreateWarehouseTransferItemDto, type CreateWarehouseTransferItemParams } from './create-warehouse-transfer-item.dto';

export class CreateWarehouseTransferDto {
  @IsOptional()
  @IsString()
  @TransformRemark()
  @IsAlphaNumericString()
  @Length(
    ValidateConst.CODE.minLength,
    ValidateConst.CODE.maxLength,
  )
  @ApiProperty({
    required: false,
  })
    code?: string;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    exportWarehouseId: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    importWarehouseId: number;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
  })
    note?: string;

  @Type(() => CreateWarehouseTransferItemDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [CreateWarehouseTransferItemDto] })
    items: CreateWarehouseTransferItemDto[];
}

export type CreateWarehouseTransferParams = {
  code?: string;
  exportWarehouseId: number;
  importWarehouseId: number;
  note?: string;
  items: CreateWarehouseTransferItemParams[];
};
