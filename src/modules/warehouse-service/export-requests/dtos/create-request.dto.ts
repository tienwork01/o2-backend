import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { ExportRequestStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min, ValidateNested,
} from 'class-validator';
import { CreateExportRequestItemDto } from './create-request-item.dto';

export class CreateExportRequestDto {
  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    lineItemId: number;

  @ApiProperty({ example: 'EX240408112154348' })
  @IsNotEmpty()
  @IsString()
    code: string;

  @ApiProperty({ example: 'SO240408112154348', required: false })
  @IsOptional()
  @IsString()
    referenceCode: string;

  @ApiProperty({ example: 123 })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    warehouseId: number;

  @ApiProperty({ example: 123 })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    typeId: number;

  @ApiProperty({ example: 'Abc', required: false })
  @IsOptional()
  @IsString()
    note: string;

  @IsOptional()
  @IsEnum(ExportRequestStatus)
  @ApiProperty({
    required: false,
    enum: ExportRequestStatus,
    // example: ['NEW', 'CANCEL'],
  })
    status: ExportRequestStatus;

  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    creatorId: number;

  @ApiProperty({ example: 'Admin' })
  @IsNotEmpty()
  @IsString()
    creatorName: string;

  @Type(() => CreateExportRequestItemDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [CreateExportRequestItemDto] })
    orderItems: CreateExportRequestItemDto[];
}
