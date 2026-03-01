import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
} from 'class-validator';

import { PaginationParamsDto } from '@n-dtos';
import { parseToISODate } from '@n-utils';
import { Transform } from 'class-transformer';

export class FilterCustomerFollowDto extends PaginationParamsDto {
  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm khách hàng lịch hẹn sắp tới bắt đầu từ',
    example: '24-01-2024', // Update with the desired date format
  })
    upcomingAppointmentFrom?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm khách hàng lịch hẹn sắp tới đến',
    example: '24-01-2024', // Update with the desired date format
  })
    upcomingAppointmentTo?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm khách hàng có ngày tạo từ',
    example: '24-01-2024', // Update with the desired date format
  })
    createdAtFrom?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm khách hàng có ngày tạo đến',
    example: '24-01-2024', // Update with the desired date format
  })
    createdAtTo?: Date;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo số điện thoại, tên hoặc mã khách hàng',
  })
    search?: string;
}

export type FilterCustomerFollowParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  upcomingAppointmentFrom?: Date;
  upcomingAppointmentTo?: Date;
  createdAtFrom?: Date;
  createdAtTo?: Date;
};
