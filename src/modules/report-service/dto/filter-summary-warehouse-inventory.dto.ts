import { ApiProperty } from '@nestjs/swagger';
import { ValidateConst } from '@n-constants';
import { Transform } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class FilterSummaryWarehouseInventoryDto {
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    warehouseId: number;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    year: number;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    month: number;
}
