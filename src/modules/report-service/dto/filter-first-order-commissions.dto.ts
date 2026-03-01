import { ValidateConst } from '@n-constants';
import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray, IsInt, IsOptional, IsString, Min,
} from 'class-validator';
import { TransformToArrayOfNumbers } from '@n-decorators';

export class FilterReportFirstOrderCommissionsDto {
  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
    description: 'Tìm kiếm theo chức danh nhân viên:',
  })
    titleIds?: number[] = [];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
    description: 'Tìm kiếm theo ID nhân viên:',
  })
    staffIds?: number[] = [];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
    description: 'Tìm kiếm theo ID chi nhánh:',
  })
    branchIds?: number[] = [];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày: yyyy-mm-dd',
    example: '2024-01-01',
  })
    from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày: yyyy-mm-dd',
    example: '2024-08-01',
  })
    to?: Date;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo id, tên khách hàng',
  })
    search?: string;
}

export type FilterReportFirstOrderCommissionsParams = {
  platformId: number;
  titleIds?: number[];
  staffIds?: number[];
  branchIds?: number[];
  search?: string;
  from?: Date;
  to?: Date;
  customerId?: number;
  offset: number;
  limit: number;
};
