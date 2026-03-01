import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class FilterVatDto {
  @ApiProperty({
    example: 'Thue',
    required: false,
  })
  @IsString()
  @IsOptional()
    search: string;

  @ApiProperty({
    example: 'true',
    description: 'Filter by isActive. Accepts true or false as strings.',
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') {
      return true;
    }
    if (value === 'false') {
      return false;
    }
    return value;
  })
    isActive?: boolean;
}
