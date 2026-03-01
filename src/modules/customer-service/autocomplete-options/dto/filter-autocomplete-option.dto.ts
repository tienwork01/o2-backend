import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { OptionType } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty, IsOptional, IsString,
} from 'class-validator';

export class FilterAutocompleteOptionDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo tên',
  })
    search?: string;

  @IsNotEmpty()
  @IsEnum(OptionType)
  @IsOptional()
  @ApiProperty({
    required: true,
    enum: OptionType,
  })
    type: OptionType;
}

export type FilterAutocompleteOptionParams = {
  search?: string;
  page?: number;
  pageSize?: number;
  type: OptionType;
};
