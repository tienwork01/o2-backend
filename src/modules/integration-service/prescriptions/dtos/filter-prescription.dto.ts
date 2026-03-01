import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { parseToISODate } from '@n-utils';
import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsInt, IsOptional, IsString, Min,
  IsBoolean,
} from 'class-validator';

export class FilterPrescriptionDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm theo ID hoặc tên khách',
  })
    search?: string;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @TransformToArrayOfNumbers()
  @ApiProperty({
    required: false,
    type: [Number],
  })
    doctorIds?: number[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày được tạo',
    type: String,
  })
    createdFrom?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày được tạo',
    type: String,
  })
    createdTo?: Date;

  @IsOptional()
  @TransformToBoolean()
  @IsBoolean()
  @ApiProperty({ required: false, example: true })
    isSent?: boolean;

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
    senderIds?: number[];

  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm giờ kê đơn nhỏ nhất',
    example: '08:00',
  })
    minPrescriptionTime?: string;

  @IsString()
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm giờ kê đơn lớn nhất',
    example: '08:00',
  })
    maxPrescriptionTime?: string;
}

export class FilterExportPrescriptionDto extends OmitType(FilterPrescriptionDto, ['page', 'pageSize']) {

}
