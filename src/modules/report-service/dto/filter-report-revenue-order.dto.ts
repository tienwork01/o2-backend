import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsOptional, IsNotEmpty, Min, IsEnum,
} from 'class-validator';

import { ValidateConst } from '@n-constants';
import { parseToISODate } from '@n-utils';
import { OrderStatus, OrderType } from '@prisma/client';
import { TransformToAnyArray, TransformToArrayOfNumbers } from '@n-decorators';

export class FilterReportRevenueByOrderDto {
  @IsNotEmpty()
  @IsEnum(OrderType)
  @ApiProperty({
    required: false,
    description: 'Chỉ có thể là SO hoặc SOR',
    enum: OrderType,
  })
    orderType: OrderType;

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
    branchIds?: number[];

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
    warehouseIds?: number[];

  @IsOptional()
  @TransformToAnyArray()
  @IsEnum(OrderStatus, { each: true })
  @ApiProperty({
    required: false,
    enum: OrderStatus,
  })
    statuses?: OrderStatus[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày: dd-mm-yyyy',
  })
    from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày: dd-mm-yyyy',
  })
    to?: Date;

  // constructor() {
  //   if (this.orderType === OrderType.SO) {
  //     this.statuses = [OrderStatus.PAID, OrderStatus.EXPORTED];
  //   } else {
  //     this.statuses = [OrderStatus.REFUNDED, OrderStatus.IMPORTED];
  //   }
  // }
}

export type FilterOrderReportParams = {
  orderType: OrderType,
  statuses?: OrderStatus[],
  branchNames?: string[];
  warehouseNames?: string[];
  from?: Date;
  to?: Date
  paymentMethodMapping?: Record<string, string>;
};
