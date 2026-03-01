import { SortOrder, ValidateConst } from "@n-constants";
import { TIMEZONE_VN } from "@n-constants/timezone.constant";
import { TransformToAnyArray, TransformToArrayOfNumbers } from "@n-decorators";
import { SearchPaginationParamsDto } from "@n-dtos";
import { parseToISODate } from "@n-utils";
import { ApiProperty } from '@nestjs/swagger';
import { ProductGroup } from "@prisma/client";
import { Transform } from "class-transformer";
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Min } from "class-validator";
import moment from "moment-timezone";

export class FilterInventoryDto extends SearchPaginationParamsDto {
  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
  })
    warehouseIds?: number[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày',
  })
    from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày',
  })
    to?: Date;

  @IsOptional()
  @TransformToAnyArray()
  @IsEnum(ProductGroup, { each: true })
  @ApiProperty({ required: false, isArray: true, enum: ProductGroup })
    groups?: ProductGroup[];

  @IsOptional()
  @IsIn(['beginningQuantity', 'totalImport', 'totalExport', 'endingQuantity'])
  @ApiProperty({
    required: false,
  })
    sortBy?: string;

  @Transform(({ value }) => value.toLowerCase())
  @IsOptional()
  @IsEnum(SortOrder)
  @ApiProperty({
    required: false,
    enum: SortOrder,
  })
    sortDirection?: string;

  @IsOptional()
  @Transform(({ value }) =>
  (Array.isArray(value)
    ? value.map((item: any) => item.toString())
    : [value.toString()]))
  @IsString({ each: true })
  @ApiProperty({
    required: false,
    isArray: true,
  })
    skus?: string[];

  constructor() {
    super();
    if (!this.from) {
      this.from = moment().tz(TIMEZONE_VN).startOf('months').toDate();
    }

    if (!this.to) {
      this.to = moment().tz(TIMEZONE_VN).endOf('days').toDate();
    }
  }
}

export type FilterInventoryParams = {
  search?: string;
  warehouseIds?: number[];
  from?: Date;
  to?: Date;
  groups?: ProductGroup[];
  productIds?: number[];
  skus?: string[];
  sortBy?: string;
  sortDirection?: string;
  page?: number;
  pageSize?: number;
}