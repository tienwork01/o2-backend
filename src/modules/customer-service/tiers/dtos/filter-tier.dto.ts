import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class FilterTierDto {
  @ApiProperty({ example: 'Hạng bạc' })
  @IsOptional()
  @IsString()
    search?: string;
}
