import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class SearchCateDto {
  @IsString()
  @IsOptional()
  @ApiProperty({ example: 'Trung tam', required: false })
    search: string;
}
