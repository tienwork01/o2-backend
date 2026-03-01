import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { parseToISODate } from '@n-utils';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { ValidateConst } from '@n-constants';

export class FilterStaffCommissionByOrderDto {
  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày:',
  })
    from?: Date;

  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày:',
  })
    to?: Date;

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    description: 'Tìm kiếm theo id sản phẩm:',
    type: Number,
  })
    productIds: number[] = [];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    description: 'Tìm kiếm theo id nhân viên:',
    type: Number,
  })
    staffIds: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
    description: 'Tìm kiếm theo id chi nhánh:',
  })
    branchIds: number[];

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo id, tên khách hàng',
  })
    search?: string;
}

export type FilterStaffCommissionByOrderParams = {
  from?: Date;
  to?: Date;
  productIds?: number[];
  staffIds?: number[];
  branchIds?: number[];
  search?: string;
  orderCode?: string;
};
