import { SortOrder, ValidateConst } from '@n-constants';
import { PaginationParamsDto } from '@n-dtos';
import { parseToISODate } from '@n-utils';
import { ApiProperty, IntersectionType, OmitType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray, IsEnum, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min,
} from 'class-validator';

class FilterAppointmentBaseDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo tên hoặc SĐT khách hàng',
  })
  search: string;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày',
    example: '2024-11-26',
  })
  from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày',
    example: '2024-11-26',
  })
  to?: Date;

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
  shiftIds: number[];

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
  branchIds: number[];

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
  productServiceIds: number[];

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
  participantIds: number[];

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
  statusIds: number[];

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
  creatorIds: number[];

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
  customerId?: number;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày',
    example: '2024-11-26',
  })
  date?: Date;
}

class FilterAppointmentSortDto {
  @IsOptional()
  @ApiProperty({
    required: false,
    enum: ['id', 'date', 'shiftId', 'bookingDate', 'createdAt'],
  })
  sortBy?: string;

  @IsOptional()
  @IsEnum(SortOrder)
  @ApiProperty({
    required: false,
    enum: SortOrder,
  })
  sortDirection?: string;
}

export class FilterAppointmentDto extends IntersectionType(
  FilterAppointmentBaseDto,
  FilterAppointmentSortDto,
  PaginationParamsDto,
) { }

export class FilterAppointmentGroupByDateAndShiftIdDto
  extends OmitType(FilterAppointmentBaseDto, ['from', 'to']) {
  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value))
  @ApiProperty({
    required: true,
    description: 'Tìm kiếm từ ngày',
    example: '2024-11-26',
  })
  date: Date;
}

export class FilterAppointmentGroupByDateRangeAndShiftIdDto extends FilterAppointmentBaseDto { }


export class FilterAppointmentByCustomerIdDto {
  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value))
  @ApiProperty({
    required: true,
    description: 'Tìm kiếm từ ngày',
    example: '2024-11-26',
  })
  date: Date;

  @IsNotEmpty()
  @IsNumber()
  @Transform(({ value }) => value ? Number(value) : value)
  @ApiProperty({
    required: true,
    type: Number,
  })
  branchId: number;
}
