import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsOptional,
} from 'class-validator';

import { parseToISODate } from '@n-utils';

export class FilterReportCustomerByChannelDto {
  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày: dd-mm-yyyy',
  })
  createdDateFrom?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày: dd-mm-yyyy',
  })
  createdDateTo?: Date;
}

export type FilterReportCustomerByChannelParams = {
  createdDateFrom?: Date;
  createdDateTo?: Date;
  branchIds?: number[];
  warehouseIds?: number[];
};
