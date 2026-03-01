import { ApiProperty, IntersectionType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray, IsBoolean, IsInt,
  IsOptional, IsString, Min,
} from 'class-validator';

import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { parseToISODate } from '@n-utils';
import { PaginationParamsDto } from '@n-dtos';

export class FilterProductConsumablesDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm sản phẩm theo mã SKU hoặc tên',
  })
    search?: string;

  @TransformToArrayOfNumbers()
  @IsArray()
  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
  })
    consumableTypeIds?: number[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày được tạo',
  })
    startDate?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày được tạo',
  })
    endDate?: Date;

  @IsOptional()
  @TransformToBoolean()
  @IsBoolean()
  @ApiProperty({ required: false, example: true, type: Boolean })
    isActive?: boolean;
}

export class FilterProductConsumablesWithPaginationDto extends IntersectionType(
  FilterProductConsumablesDto,
  PaginationParamsDto,
) { }
