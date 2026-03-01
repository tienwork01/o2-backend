import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean, IsNumber, IsOptional, IsString,
} from 'class-validator';
import { TransformToBoolean } from '@n-decorators';
import { Transform } from 'class-transformer';

export class FilterCheckupCountDto extends PaginationParamsDto {
  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
  })
    search?: string;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ required: false })
    branchId?: number;

  @IsOptional()
  @IsBoolean()
  @TransformToBoolean()
  @ApiProperty({ required: false, example: 1 })
    isGetAll?: boolean;
}

export type FilterCheckupCountParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  branchId?: number;
  isGetAll?: boolean;
};
