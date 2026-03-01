import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsOptional,
  Min,
} from 'class-validator';

import { parseToISODate } from '@n-utils';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { ValidateConst } from '@n-constants';

export class FilterCustomerByStaffAssignmentsDto {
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
    titleIds?: number[];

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
