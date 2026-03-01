import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDefined,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsDateString,
  ValidateNested,
  IsDate,
  IsBoolean,
} from 'class-validator';

export class ElectronicInvoiceItemDto {
  @IsNotEmpty()
  @IsNumber()
  @ApiProperty({
    required: true,
    description: 'ID chi tiết hóa đơn',
  })
    id: number;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'RefId của hóa đơn',
  })
    refId?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Mã hàng hoá',
  })
    inventoryItemCode?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Ghi chú',
  })
    description?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Đơn vị tính',
  })
    unitName?: string;

  @IsOptional()
  @IsNumber()
  @ApiProperty({
    required: false,
    description: 'Số lượng',
  })
    quantity?: number;

  @IsOptional()
  @IsNumber()
  @ApiProperty({
    required: false,
    description: 'Đơn giá',
  })
    unitPrice?: number;

  @IsOptional()
  @IsNumber()
  @ApiProperty({
    required: false,
    description: 'Thành tiền quy đổi',
  })
    amount?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Thuế suất GTGT',
  })
    vatName?: string;

  @IsOptional()
  @IsNumber()
  @ApiProperty({
    required: false,
    description: 'Tiền GTGT quy đổi',
  })
    vatAmount?: number;

  @IsOptional()
  @IsBoolean()
  @ApiProperty({
    required: false,
    description: 'Hàng khuyến mãi',
  })
    isPromotion?: boolean;

  @IsOptional()
  @IsNumber()
  @ApiProperty({
    required: false,
    description: 'Đơn giá sau thuế',
  })
    unitAfterTax?: number;

  @IsOptional()
  @IsNumber()
  @ApiProperty({
    required: false,
    description: 'Thành tiền sau thuế',
  })
    amountAfterTax?: number;

  @IsOptional()
  @IsBoolean()
  @ApiProperty({
    required: false,
    description: 'Trạng thái gửi lên Meinvoice',
  })
    shouldBeSentToMisa?: boolean;
}

export class UpdateElectronicInvoiceDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Mã hóa đơn',
  })
    refId?: string;

  @IsOptional()
  @IsNumber()
  @ApiProperty({
    required: false,
    description: 'Loại hóa đơn',
  })
    refType?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tên công ty',
  })
    accountObjectName?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Mã số thuế công ty',
  })
    accountObjectTaxCode?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Địa chỉ khách hàng',
  })
    accountObjectAddress?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tên người mua hàng',
  })
    contactName?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Email người nhận',
  })
    receiverEmail?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Phương thức thanh toán',
  })
    paymentMethod?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Ký hiệu hóa đơn',
  })
    invSeries?: string;

  @IsOptional()
  @IsDateString()
  @ApiProperty({
    required: false,
    description: 'Ngày lập hóa đơn',
  })
    invDate?: string;

  @IsOptional()
  @IsNumber()
  @ApiProperty({
    required: false,
    description: 'Tổng tiền thanh toán quy đổi',
  })
    totalAmount?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Thuế suất GTGT',
  })
    vatName?: string;

  @IsOptional()
  @IsNumber()
  @ApiProperty({
    required: false,
    description: 'Trạng thái phát hành',
  })
    publishStatus?: number;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value))
  @IsDate()
  @ApiProperty({
    required: false,
    description: 'Ngày tạo bản ghi',
  })
    createdAt?: Date;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Người tạo bản ghi',
  })
    createdByName?: string;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value))
  @IsDate()
  @ApiProperty({
    required: false,
    description: 'Ngày sửa bản ghi',
  })
    modifiedAt?: Date;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Người sửa bản ghi',
  })
    updatedByName?: string;

  @IsOptional()
  @IsNumber()
  @ApiProperty({
    required: false,
    description: 'Trạng thái hóa đơn',
  })
    eInvoiceStatus?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tên kho xuất',
  })
    listFromStockName?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Số hóa đơn',
  })
    invNo?: string;

  @ValidateNested()
  @IsDefined()
  @Type(() => ElectronicInvoiceItemDto)
  @ApiProperty({ type: [ElectronicInvoiceItemDto] })
    items: ElectronicInvoiceItemDto[];
}
