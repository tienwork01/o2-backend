import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber } from 'class-validator';
import { Transform } from 'class-transformer';

export class NearestBranchDto {
  @ApiProperty({
    description: 'Latitude coordinate',
    example: 10.762622,
  })
  @IsNotEmpty()
  @IsNumber()
  @Transform(({ value }) => parseFloat(value))
    lat: number;

  @ApiProperty({
    description: 'Longitude coordinate',
    example: 106.660172,
  })
  @IsNotEmpty()
  @IsNumber()
  @Transform(({ value }) => parseFloat(value))
    long: number;
}
