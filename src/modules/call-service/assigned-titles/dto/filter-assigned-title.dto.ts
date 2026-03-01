import { TransformToBoolean } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional, IsString,
} from 'class-validator';

export class FilterAssignedTitleDto extends PaginationParamsDto {
  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
  })
    search?: string;

  @IsOptional()
  @IsBoolean()
  @TransformToBoolean()
  @ApiProperty({ required: false, example: 1 })
    isActive?: boolean;
}

export class FilterAssignedTitleParams {
  page?: number;

  pageSize?: number;

  search?: string;

  isActive?: boolean;
}
