import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  Min,
} from 'class-validator';

import { parseToISODate } from '@n-utils';
import { TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { ValidateConst } from '@n-constants';

export class FilterReportArrivalDto {
  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    type: Number,
  })
    branchIds: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    customerGroupIds?: number[];

  @IsOptional()
  @IsBoolean()
  @TransformToBoolean()
  @ApiProperty({ required: false, example: true })
    isHasMedicalRecord?: boolean;

  @IsOptional()
  @IsBoolean()
  @TransformToBoolean()
  @ApiProperty({ required: false, example: true })
    isNewCustomer?: boolean;

  @IsOptional()
  @IsBoolean()
  @TransformToBoolean()
  @ApiProperty({ required: false, example: true })
    isHasAppointment?: boolean;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày: dd-mm-yyyy',
  })
    from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày: dd-mm-yyyy',
  })
    to?: Date;
}

export type FilterReportArrivalParams = {
  branchIds?: number[];
  customerGroupIds?: number[];
  isHasMedicalRecord?: boolean;
  isNewCustomer?: boolean;
  isHasAppointment?: boolean;
  from?: Date;
  to?: Date
};
