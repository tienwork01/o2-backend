import { ValidateConst } from '@n-constants';
import { IsOptional, IsInt, Min } from 'class-validator';

import { TransformToArrayOfNumbers } from '@n-decorators';
import { DateRangeDto } from '@n-dtos';

import { ApiProperty } from '@nestjs/swagger';

export class FilterReportContactChannelDto extends DateRangeDto {}

export class FilterReportCompanySourceDto extends DateRangeDto {}

export class FilterReportVipDto extends DateRangeDto {
  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    type: Number,
  })
    branchIds: number[];
}

export type FilterReportContactChannelParams = {
  from?: Date;
  to?: Date;
  branchIds?: number[];
  warehouseIds?: number[];
}
