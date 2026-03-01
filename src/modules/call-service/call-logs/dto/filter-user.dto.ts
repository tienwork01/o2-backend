import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsIn,
  IsNotEmpty,
  IsOptional, IsString,
} from 'class-validator';

export class FilterUserDto extends PaginationParamsDto {
  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
  })
    search?: string;

  @IsNotEmpty()
  @IsString()
  @IsIn(['caller', 'receiver'])
  @ApiProperty({
    required: false,
  })
    type: 'caller' | 'receiver';
}

export type FilterUserParams = {
  search?: string;
  page?: number;
  pageSize?: number;
  type: 'caller' | 'receiver';
};
