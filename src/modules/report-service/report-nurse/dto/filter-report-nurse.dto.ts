import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class FilterReportNurseDto extends PaginationParamsDto {
  @IsInt()
  @IsNotEmpty()
  @Type(() => Number)
  @ApiProperty({
    required: false,
  })
    branchId?: number;

  @IsOptional()
  @IsIn(['staffName', 'customerCount', 'averageTime', 'lastAssignCustomer', 'shift'])
  @ApiProperty({
    required: false,
    description: 'staffName | customerCount | averageTime | lastAssignCustomer | shift',
  })
    sortBy?: 'staffName' | 'customerCount' | 'averageTime' | 'lastAssignCustomer' | 'shift';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  @ApiProperty({
    required: false,
    description: 'asc | desc',
  })
    sortDirection?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
  })
    search?: string;
}
