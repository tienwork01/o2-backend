import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsNumber, IsArray } from 'class-validator';

export class FilterWorkScheduleDto {
  @Transform(({ value }) => (Array.isArray(value) ? value.map(Number) : [Number(value)]))
  @IsArray()
  @IsOptional()
  @IsNumber({}, { each: true })
  @ApiProperty({ required: false, type: [Number] })
    branchIds: number[];

  @Transform(({ value }) => (Array.isArray(value) ? value.map(Number) : [Number(value)]))
  @IsArray()
  @IsOptional()
  @IsNumber({}, { each: true })
  @ApiProperty({ required: false, type: [Number] })
    titleIds: number[];

  @Transform(({ value }) => (Array.isArray(value) ? value.map(Number) : [Number(value)]))
  @IsArray()
  @IsOptional()
  @IsNumber({}, { each: true })
  @ApiProperty({ required: false, type: [Number] })
    staffIds: number[];
}
