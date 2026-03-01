import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt, IsNotEmpty, IsOptional, IsString, Min,
} from 'class-validator';

import { ValidateConst } from '@n-constants';
import { PaginationParamsDto } from '@n-dtos';

export class FilterQueueStaffDto extends PaginationParamsDto {
  @IsNotEmpty()
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    queueId: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    search?: string;
}

export type FilterQueueStaffParams = {
  page?: number;
  pageSize?: number;
  queueId: number;
  search?: string;
};
