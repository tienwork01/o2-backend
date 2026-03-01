import { IsOptional } from 'class-validator';

import { parseToISODate } from '@n-utils/common.util';
import { ApiProperty } from '@nestjs/swagger';

import { Transform } from 'class-transformer';

export class FilterConfigurationDto {
  @IsOptional()
  @Transform(({ value }) => parseToISODate(value))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo ngày',
  })
    date?: Date;
}
