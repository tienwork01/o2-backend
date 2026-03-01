import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class FilterClinicDto {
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
    type: Number,
    description: 'Tìm kiếm theo id nhân viên:',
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
    description: 'Tìm kiếm theo id chi nhánh:',
  })
    branchIds?: number[] = [];

  @IsOptional()
  @TransformToBoolean()
  @IsBoolean()
  @ApiProperty({
    required: false,
    type: Boolean,
  })
    isApproved?: boolean;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo id, tên khách hàng',
  })
    search?: string;
}

export type FilterClinicParams = {
  from?: Date;
  to?: Date;
  staffIds?: number[];
  branchIds?: number[];
  isApproved?: boolean;
  search?: string;
  serviceUsageId?: number;
};
