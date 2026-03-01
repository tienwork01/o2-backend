import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional, IsString,
} from 'class-validator';

import { TransformToBoolean } from '@n-decorators';

export class FilterConsumableTypeDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm sản phẩm theo mã SKU hoặc tên',
  })
    search?: string;

  @IsOptional()
  @TransformToBoolean()
  @IsBoolean()
  @ApiProperty({ required: false, example: true, type: Boolean })
    isActive?: boolean;
}

export type FilterConsumableTypeParams = {
  search?: string;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
};
