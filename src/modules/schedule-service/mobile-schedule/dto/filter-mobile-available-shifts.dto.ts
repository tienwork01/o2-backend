import { parseToISODate } from '@n-utils';
import { ValidateConst, type MOBILE_USERS_TITLE_NAME } from '@n-constants';
import {
  IsInt, IsNotEmpty, IsOptional, IsString, Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { PaginationParamsDto } from '@n-dtos';

export class FilterMobileAvailableShiftsDto {
  @ApiProperty({ example: 4 })
  @IsNotEmpty()
  @Type(() => Number)
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    branchId: number;

  @ApiProperty({ example: 40 })
  @IsNotEmpty()
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
    productServiceId: number;

  @Transform(({ value }) => parseToISODate(value))
  @IsNotEmpty()
  @ApiProperty({ example: '2025-01-24' })
    date: Date;
}

export class FilterMobileAvailableStaffsDto extends PaginationParamsDto {
  @ApiProperty({ example: 4 })
  @IsNotEmpty()
  @Type(() => Number)
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    branchId: number;

  @Transform(({ value }) => parseToISODate(value))
  @IsNotEmpty()
  @ApiProperty({ example: '2025-01-24' })
    date: Date;

  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
    shiftId: number;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  @ApiProperty({ required: false, example: 'Nguyen Van A' })
    search?: string;
}

export type ITitleNameMobile = (typeof MOBILE_USERS_TITLE_NAME)[keyof typeof MOBILE_USERS_TITLE_NAME];
export type FilterMobileAvailableStaffsParams = {
  titleIds: number[];
  titleName: ITitleNameMobile;
  search?: string;
  branchId?: number;
};
