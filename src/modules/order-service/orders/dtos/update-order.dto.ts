import { ApiProperty, OmitType, PartialType } from '@nestjs/swagger';
import {
  IsInt, IsNotEmpty, IsOptional, IsString, Min, ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { OrderStatus } from '@prisma/client';
import { ValidateConst } from '@n-constants';
import { TransformToBoolean } from '@n-decorators';
import {
  CreateOrderDto, CreateOrderWithBarcodesDto, CreateOrderWithPromotionsAndBarcodesDto, CreateOrderWithPromotionsDto,
} from './create-order.dto';
import { CreateOrderPaymentDto } from './create-order-payment.dto';

export class UpdateOrderDto extends PartialType(
  OmitType(CreateOrderDto, [
    'orderType',
    'referenceCode',
    'customerId',
    'customerName',
    'customerPhone',
    'customerGroupId',
    'customerEmail',
  ] as const),
) { }

export class UpdateOrderWithBarcodesDto extends PartialType(
  OmitType(CreateOrderWithBarcodesDto, [
    'orderType',
    'referenceCode',
    'customerId',
    'customerName',
    'customerPhone',
    'customerGroupId',
    'customerEmail',
  ] as const),
) { }

export class UpdateOrderWithPromotionsDto extends PartialType(
  OmitType(CreateOrderWithPromotionsDto, [
    'orderType',
    'referenceCode',
    'customerId',
    'customerName',
    'customerPhone',
    'customerGroupId',
    'customerEmail',
  ] as const),
) { }

export class UpdateOrderWithPromotionsAndBarcodesDto extends PartialType(
  OmitType(CreateOrderWithPromotionsAndBarcodesDto, [
    'orderType',
    'referenceCode',
    'customerId',
    'customerName',
    'customerPhone',
    'customerGroupId',
    'customerEmail',
  ] as const),
) { }

export class UpdateOrderStatusDto {
  @ApiProperty({
    example: 'CANCEL',
  })
  @IsNotEmpty()
  @IsString()
    status: OrderStatus;
}

export class UpdateOrderPaymentDto {
  @Type(() => CreateOrderPaymentDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [CreateOrderPaymentDto] })
    orderPayments: CreateOrderPaymentDto[];

  @ApiProperty({ example: '1' })
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    cashierId?: number;

  @ApiProperty({ example: 'Cashier 1' })
  @IsOptional()
  @IsString()
    cashierName?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @TransformToBoolean()
    isDeduct?: boolean;

  constructor() {
    this.isDeduct = false;
  }
}
