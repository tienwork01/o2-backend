import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
} from 'class-validator';

import { PaginationParamsDto } from '@n-dtos';

export class SearchCustomerDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo số điện thoại hoặc tên',
    // example: '0399344239',
  })
    search?: string;
}
