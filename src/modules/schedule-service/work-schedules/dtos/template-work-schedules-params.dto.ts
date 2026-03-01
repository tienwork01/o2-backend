import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray, IsDate, IsInt, IsNumber, IsOptional, Min,
} from 'class-validator';

export class TemplateWorkSchedulesParamsDto {
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ example: 70 })
    branchId: number;

  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ example: 17 })
    titleId: number;

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
    description: 'Lọc theo ID nhân viên:',
  })
    staffIds?: number[] = [];

  @Transform(({ value }) => new Date(value))
  @IsDate()
  @ApiProperty({ example: '2024-01-01' })
    from: Date;

  @Transform(({ value }) => new Date(value))
  @IsDate()
  @ApiProperty({ example: '2024-02-02' })
    to: Date;
}
