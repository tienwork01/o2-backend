import { ApiProperty } from '@nestjs/swagger';

import {
  IsEnum,
  IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Min,
} from 'class-validator';

import { PaginationParamsDto } from '@n-dtos';
import { Transform } from 'class-transformer';
import { ValidateConst } from '@n-constants';
import { ProductGroup } from '@prisma/client';

export enum VisitSummaryStatus {
  USING = 'USING',
  FINISHED = 'FINISHED',
}

export class FilterVisitSummaryDto extends PaginationParamsDto {
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @IsNotEmpty()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ description: 'Mã khách hàng' })
    customerId: number;

  @IsOptional()
  @IsEnum(ProductGroup)
  @ApiProperty({ description: 'Loại sản phẩm', enum: ProductGroup, required: false })
    group?: ProductGroup;

  @IsOptional()
  @IsString()
  @ApiProperty({ description: 'Tìm kiếm thuốc, sản phẩm hoặc dịch vụ', required: false })
    search?: string;

  @IsOptional()
  @IsIn(Object.values(VisitSummaryStatus))
  @ApiProperty({ description: 'Trạng thái', enum: VisitSummaryStatus, required: false })
    status?: VisitSummaryStatus;
}

export class FilterVisitSummaryParams {
  customerId: number;

  group?: ProductGroup;

  search?: string;

  status?: VisitSummaryStatus;

  page?: number;

  pageSize?: number;
}
