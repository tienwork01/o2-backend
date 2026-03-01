import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt, IsOptional, Min,
} from 'class-validator';

export class FilterAppointmentReportDto {
  @IsOptional()
  @Transform(({ value }) => parseToISODate(value))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày',
    example: '24-01-2024',
  })
    from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày',
    example: '24-01-2024',
  })
    to?: Date;

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    type: Number,
  })
    branchIds: number[];
}
