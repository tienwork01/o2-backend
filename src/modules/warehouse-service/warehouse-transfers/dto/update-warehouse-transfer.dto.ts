import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt, IsOptional, IsString,
  MaxLength, Min,
  ValidateNested,
} from 'class-validator';
import { CreateWarehouseTransferItemDto, CreateWarehouseTransferItemParams } from './create-warehouse-transfer-item.dto';

export class UpdateWarehouseTransferDto {
  @ApiProperty({ required: true })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    exportWarehouseId: number;

  @ApiProperty({ required: true })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    importWarehouseId: number;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @MaxLength(ValidateConst.DESCRIPTION.maxLength)
    note?: string;

  @Type(() => CreateWarehouseTransferItemDto)
  @ValidateNested()
  @ApiProperty({ type: [CreateWarehouseTransferItemDto] })
    items: CreateWarehouseTransferItemDto[];
}

export type UpdateWarehouseTransferParams = {
  exportWarehouseId: number;
  importWarehouseId: number;
  note?: string;
  items: CreateWarehouseTransferItemParams[];
};
