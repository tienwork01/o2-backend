import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { parseToISODate } from '@n-utils';
import { ReportCommissionConsultantType } from '@prisma/client';
import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';

export class FilterReportServiceCommissionRevenueConsultantDto {
  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    staffIds?: number[];

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo id, tên khách hàng',
  })
    search?: string;

  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày:',
  })
    from: Date;

  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày:',
  })
    to: Date;
}

export type FilterReportServiceCommissionRevenueConsultantParams = {
  from?: Date;
  to?: Date;
  staffIds?: number[];
  type?: ReportCommissionConsultantType;
  orderCode?: string;
  orderCodes?: string[]; // Đơn trả
  consultorTitleIds?: number[];
  search?: string;
  visitId?: number;
};
