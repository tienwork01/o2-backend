import { COMMON_CONSTANT } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsOptional, IsString, Max,
  Min,
} from 'class-validator';

export class PaginationParamsDto {
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @ApiProperty({ required: false, example: 1 })
    page?: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(200)
  @ApiProperty({ required: false, example: 10 })
    pageSize?: number;

  constructor() {
    this.page = COMMON_CONSTANT.DEFAULT_PAGE;
    this.pageSize = COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
  }
}

export class SearchPaginationParamsDto extends PaginationParamsDto {
  @IsString()
  @IsOptional()
  @ApiProperty({ required: false })
    search?: string;
}
