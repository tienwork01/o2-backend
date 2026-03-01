import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt, IsOptional, IsString, Min,
} from 'class-validator';
import { ValidateConst } from '@n-constants';
import { TransformToBoolean } from '@n-decorators';

export class FilterQueueDto extends PaginationParamsDto {
  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
  })
    search?: string;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false, example: 1 })
    branchId?: number;

  @IsOptional()
  @IsBoolean()
  @TransformToBoolean()
  @ApiProperty({ required: false, example: 1 })
    isReceiving?: boolean;

  @IsOptional()
  @IsBoolean()
  @TransformToBoolean()
  @ApiProperty({ required: false, example: 1 })
    isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  @TransformToBoolean()
  @ApiProperty({ required: false, example: 1 })
    isGetAll?: boolean;
}

export class FilterQueueParams {
  page?: number;

  pageSize?: number;

  search?: string;

  branchId?: number;

  isReceiving?: boolean;

  isActive?: boolean;

  isGetAll?: boolean;
}
