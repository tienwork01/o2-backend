import { ValidateConst } from '@n-constants/validation.constant';
import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsInt, IsNotEmpty,
  IsOptional,
  Min,
} from 'class-validator';
import { TransformToArrayOfNumbers } from '@n-decorators';

export class FilterAvailableShiftsForAppointmentsDto {
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    branchId: number;

  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    productServiceId: number;

  @Transform(({ value }) => new Date(value))
  @IsNotEmpty()
  @ApiProperty({ example: '2024-01-01' })
    date: Date;

  @IsOptional()
  @IsArray()
  @TransformToArrayOfNumbers()
  @ApiProperty({
    required: false,
    type: [Number],
  })
    staffIds?: number[];
  
  @IsInt()
  @Type(() => Number)
  @IsOptional()
    oldId?: number;
}

export class FilterAvailableShiftsForAppointmentsWithScheduledStaffsDto
  extends OmitType(
    FilterAvailableShiftsForAppointmentsDto,
    ['productServiceId'] as const,
  ) {
  @IsNotEmpty()
  @IsArray()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => Number(item))
      : [Number(value)]))
  @ApiProperty({
    required: false,
    type: [Number],
  })
    staffIds: number[];
}

export type FilterAvailableShiftsForAppointmentsWithScheduleSettingsDto = FilterAvailableShiftsForAppointmentsWithScheduledStaffsDto;

export type FilterAvailableShiftsForAppointmentsParams = {
  branchId: number;
  productServiceId: number;
  date: Date;
  staffIds?: number[];
  oldId?: number;
}
