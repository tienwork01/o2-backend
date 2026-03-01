import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsOptional,
} from 'class-validator';

export class DownloadTemplateOrderDto {
  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày được tạo',
  })
    date?: Date;
}

export type DownloadTemplateOrderParams = {
  date?: Date;
};
