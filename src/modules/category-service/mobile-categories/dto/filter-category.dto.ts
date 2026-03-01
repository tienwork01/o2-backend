import { ApiProperty } from '@nestjs/swagger';
import { CategoryType } from '@prisma/client';
import {
  IsOptional, IsString,
} from 'class-validator';

export class FilterCateDto {
  @ApiProperty({
    required: false,
    example: 'branch',
    type: CategoryType,
  })
  @IsString()
  @IsOptional()
    type: CategoryType;
}
