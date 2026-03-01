import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNumber } from 'class-validator';

export class FilterDoseLogsDto {
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ example: 1, required: true })
    doseId: number;
}
