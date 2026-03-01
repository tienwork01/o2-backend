import { TransformToArrayOfNumbers } from '@n-decorators';
import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray, IsInt, IsNotEmpty, IsOptional,
} from 'class-validator';

export class FilterReportConsumablesDto {
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @TransformToArrayOfNumbers()
  @ApiProperty({
    required: false,
    type: [Number],
  })
    consumableTypeIds?: number[];

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @TransformToArrayOfNumbers()
  @ApiProperty({
    required: false,
    type: [Number],
    description: 'Lọc theo chi nhánh - ảnh hưởng đến Số lượng sử dụng (tạm tính)',
  })
    branchIds?: number[];

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @TransformToArrayOfNumbers()
  @ApiProperty({
    required: false,
    type: [Number],
    description: 'Lọc theo kho - ảnh hưởng đến Số lượng sử dụng (thực tế)',
  })
    warehouseIds?: number[];

  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: true,
    description: 'Tìm kiếm từ ngày được tạo',
  })
    from: Date;

  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: true,
    description: 'Tìm kiếm đến ngày được tạo',
  })
    to: Date;
}

export type FilterReportConsumablesParams = {
  consumableTypeIds?: number[];
  branchIds?: number[];
  warehouseIds?: number[];
  from: Date;
  to: Date;
};
