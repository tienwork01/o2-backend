import { ValidateConst } from '@n-constants';
import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt, IsNotEmpty, IsOptional, IsString, Min,
} from 'class-validator';

export class FilterOptionStaffDto extends PaginationParamsDto {
  @IsNotEmpty()
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    branchId: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: true })
    titleName?: string;
}

export type FilterOptionStaffParams = {
  page?: number;
  pageSize?: number;
  branchId: number;
  titleName?: string;
};
