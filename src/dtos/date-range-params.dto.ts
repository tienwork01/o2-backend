import { IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { parseToISODate } from '@n-utils';

export class DateRangeDto {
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
