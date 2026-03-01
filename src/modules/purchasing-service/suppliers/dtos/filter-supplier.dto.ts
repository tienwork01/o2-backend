import { TransformToBoolean } from '@n-decorators';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';

export class FilterSupplierDto extends PaginationParamsDto {
  @IsOptional()
  @TransformToBoolean()
  @IsBoolean()
  @ApiProperty({ required: false })
    isActive?: boolean;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    search?: string;
}

export type FilterSupplierParams = {
  isActive?: boolean;
  search?: string;
  page?: number;
  pageSize?: number;
};
