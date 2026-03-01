import { ValidateConst } from '@n-constants/validation.constant';
import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty, PickType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsInt, IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class FilterAvailableStaffsDto extends PaginationParamsDto {
  @IsNotEmpty()
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    staffTitleId: number;

  @IsInt()
  @IsNotEmpty()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    branchId: number;

  @IsNotEmpty()
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    productServiceId: number;

  @Transform(({ value }) => new Date(value))
  @IsOptional()
  @ApiProperty({ example: '2024-01-01' })
    date?: Date;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false, example: 1 })
    shiftId?: number;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  @ApiProperty({ required: false, example: 'Nguyen Van A' })
    search?: string;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false, example: 1 })
    appointmentId?: number;
}

export class FilterAvailableStaffsRepositoryDto extends PickType(FilterAvailableStaffsDto, ['branchId', 'date', 'shiftId', 'search', 'appointmentId'] as const) {
  @IsOptional()
  @IsArray()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => Number(item))
      : [Number(value)]))
  @ApiProperty({
    required: false,
    type: [Number],
  })
    staffTitleIds?: number[];

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @ApiProperty({ required: false, example: 1 })
    limit?: number;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @ApiProperty({ required: false, example: 1 })
    offset?: number;

  @IsOptional()
  @IsArray()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => Number(item))
      : [Number(value)]))
  @ApiProperty({
    required: false,
    type: [Number],
  })
    shiftIds?: number[];
}
