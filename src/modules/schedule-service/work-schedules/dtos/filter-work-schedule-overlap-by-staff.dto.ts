import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray, IsDate,
  IsNumber,
  IsOptional,
} from 'class-validator';

export class FilterWorkScheduleOverlapByStaffDto {
  @Transform(({ value }) => new Date(value))
  @IsDate()
  @ApiProperty({ example: '2024-03-01', required: true })
    date: Date;

  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ example: 1, required: true })
    branchId: number;

  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ example: 1, required: true })
    productServiceId: number;

  @Transform(({ value }) => (Array.isArray(value) ? value.map(Number) : [Number(value)]))
  @IsArray()
  @IsOptional()
  @IsNumber({}, { each: true })
  @ApiProperty({ example: [1, 2, 3], required: false, type: [Number] })
    staffIds: number[];

  @Transform(({ value }) => Number(value))
  @IsNumber()
  @IsOptional()
  @ApiProperty({ example: 1, required: false })
    shiftId?: number;
}
