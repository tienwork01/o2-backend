import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean, IsNotEmpty, IsNumber, IsOptional,
  IsString,
} from 'class-validator';

export class CreateWorkScheduleDto {
  @IsNumber()
  @IsNotEmpty()
  @Transform(({ value }) => Number(value))
  @ApiProperty({ example: 1 })
  branchId: number;

  @IsNumber()
  @IsNotEmpty()
  @Transform(({ value }) => Number(value))
  @ApiProperty({ example: 1 })
  staffId: number;

  @IsNumber()
  @IsNotEmpty()
  @Transform(({ value }) => Number(value))
  @ApiProperty({ example: 2 })
  titleId: number;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: '08:00' })
  startTime: string;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: '10:30' })
  endTime: string;

  @Transform(({ value }) => parseToISODate(value))
  @IsNotEmpty()
  @ApiProperty({ example: '2024-01-01' })
  date: Date;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
  isBookable: boolean;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
  isActive: boolean = false;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true, description: 'If true, will deactivate other schedules of the same staff on the same date' })
  shouldDeactivateOthers?: boolean;

  constructor() {
    if (this.isActive) {
      this.isBookable = true; // Default value
    }
  }
}

export type CreateWorkScheduleParams = {
  branchId: number;
  staffId: number;
  titleId: number;
  startTime: string;
  endTime: string;
  date: Date;
  isBookable: boolean;
  isActive: boolean;
  shouldDeactivateOthers?: boolean;
};
