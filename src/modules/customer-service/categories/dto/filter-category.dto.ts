import { ApiProperty } from '@nestjs/swagger';
import { CategoryType } from '@prisma/client';
import { IsOptional, IsString } from 'class-validator';

export class FilterCateDto {
  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
    example: 'warehouse',
  })
    type: CategoryType;
}
