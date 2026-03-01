import { TransformToAnyArray, TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { ElectronicInvoiceVerifiedStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsInt, IsOptional, IsString,
  IsEnum,
  IsIn,
  IsBoolean,
} from 'class-validator';

export class FilterElectronicInvoicesDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo mã đơn hoặc khách hàng',
  })
    search?: string;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày được tạo',
    type: String,
  })
    invDateFrom?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày được tạo',
    type: String,
  })
    invDateTo?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày được tạo',
    type: String,
  })
    sentFrom?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày được tạo',
    type: String,
  })
    sentTo?: Date;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @TransformToArrayOfNumbers()
  @ApiProperty({
    required: false,
    type: [Number],
  })
    sentByIds?: number[];

  @IsOptional()
  @TransformToAnyArray()
  @IsEnum(ElectronicInvoiceVerifiedStatus, { each: true })
  @ApiProperty({
    required: false,
    enum: ElectronicInvoiceVerifiedStatus,
    isArray: true,
    example: ['PENDING', 'VERIFIED'],
  })
    verifiedStatuses?: ElectronicInvoiceVerifiedStatus[];

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsIn([0, 1, 2, 3])
  @ApiProperty({
    required: false,
    enum: [0, 1, 2, 3],
    example: 0,
  })
    publishStatus?: number;

  @IsOptional()
  @TransformToArrayOfNumbers()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo chi nhánh',
    type: [Number],
  })
    branchIds?: number[];

  @IsOptional()
  @IsArray()
  @TransformToBoolean({ each: true })
  @IsBoolean({ each: true })
  @ApiProperty({ required: false })
    needsPriceAttention?: boolean[];
}
