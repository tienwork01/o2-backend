import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
} from 'class-validator';

export class ToggleWorkScheduleDto {
  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({ example: 1 })
    branchId: number;

  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({ example: 1 })
    staffId: number;

  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({ example: 2 })
    titleId: number;

  @IsNumber()
  @IsNotEmpty()
  @ApiProperty({ example: 1 })
    shiftId: number;

  @Transform(({ value }) => parseToISODate(value))
  @IsNotEmpty()
  @ApiProperty({ example: '2024-01-01' })
    date: Date;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
    isBookable: boolean;

  // @IsNumber()
  // @IsOptional()
  // @ApiProperty({ example: '1' })
  //   numberCustomers: number;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
    isActive: boolean;
}
