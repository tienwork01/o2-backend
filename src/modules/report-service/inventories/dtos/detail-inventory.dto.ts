import { ValidateConst } from "@n-constants";
import { parseToISODate } from "@n-utils";
import { ApiProperty } from '@nestjs/swagger';
import { ProductGroup } from "@prisma/client";
import { Transform } from "class-transformer";
import { IsIn, IsInt, IsOptional, Min } from "class-validator";
import { PaginationParamsDto } from "@n-dtos";

export class GetDetailInventoryDto {
  @IsOptional()
  @IsInt()
  @Transform(({ value }) => Number(value))
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
  })
    productId: number;

  @IsOptional()
  @IsInt()
  @Transform(({ value }) => Number(value))
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
  })
    warehouseId: number;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: true,
    description: 'Tìm kiếm từ ngày',
  })
    from: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: true,
    description: 'Tìm kiếm đến ngày',
  })
    to: Date;

  @IsOptional()
  @IsIn(['beginningQuantity', 'totalImport', 'totalExport', 'endingQuantity'])
  @ApiProperty({
    required: true,
  })
    column: 'beginningQuantity' | 'totalImport' | 'totalExport' | 'endingQuantity';
}

export type GetDetailInventoryParams = {
  productId: number;
  warehouseId: number;
  from: Date;
  to: Date;
  stockZoneIds?: number[];
  column: 'beginningQuantity' | 'totalImport' | 'totalExport' | 'endingQuantity';
}