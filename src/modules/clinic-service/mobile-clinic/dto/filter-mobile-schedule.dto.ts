import { ValidateConst } from '@n-constants';
import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsInt, IsNotEmpty, Min,
} from 'class-validator';

export class FilterMobileScheduleDto {
  @Transform(({ value }) => parseToISODate(value))
  @IsNotEmpty()
  @ApiProperty({ example: '2024-01-01' })
    date: Date;

  @IsNotEmpty()
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    description: 'User ID',
    example: 1,
  })
    staffId: number;
}
