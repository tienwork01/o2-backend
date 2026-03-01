import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class SearchScreensDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    example: 'warehouses',
  })
    search?: string;
}
