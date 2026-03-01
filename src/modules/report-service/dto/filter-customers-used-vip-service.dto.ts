import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional } from 'class-validator';

export class FilterUsedVIPServiceCustomerDto {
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

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày: dd-mm-yyyy',
  })
    serviceUsageDateFrom?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày: dd-mm-yyyy',
  })
    serviceUsageDateTo?: Date;
}

export type FilterUsedVIPServiceCustomerParams = {
  from?: Date;
  to?: Date;
  serviceUsageDateFrom?: Date;
  serviceUsageDateTo?: Date;
};
