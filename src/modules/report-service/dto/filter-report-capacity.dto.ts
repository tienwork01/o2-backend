import {
  IsDate,
  IsInt,
  IsNotEmpty,
  Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ValidateConst } from '@n-constants';
import { Transform } from 'class-transformer';
import { parseToISODate } from '@n-utils';

export class FilterReportCapacityDto {
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    branchId: number;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    titleId: number;

  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @IsDate()
  @ApiProperty({
    required: true,
    description: 'Ngày cần thống kê công suất: yyyy-mm-dd',
    example: '2024-12-02',
    type: String,
  })
    date: Date;
}
