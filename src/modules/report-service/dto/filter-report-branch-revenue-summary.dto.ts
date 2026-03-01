import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsOptional, Min,
} from 'class-validator';

import { ValidateConst } from '@n-constants';
import { parseToISODate } from '@n-utils';
import { TransformToArrayOfNumbers } from '@n-decorators';

export class FilterReportBranchRevenueSummaryDto {
  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    branchIds?: number[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày: dd-mm-yyyy',
  })
    from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày: dd-mm-yyyy',
  })
    to?: Date;
}

export type FilterReportBranchRevenueSummaryParams = {
  branchIds?: number[];
  from?: Date;
  to?: Date;
};
