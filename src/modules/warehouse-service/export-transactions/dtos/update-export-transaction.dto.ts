import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt, IsOptional, IsString,
  MaxLength, Min,
  ValidateNested,
} from 'class-validator';
import { CreateExportTransactionItemDto, CreateExportTransactionItemParams } from './create-export-transaction-item.dto';

export class UpdateExportTransactionDto {
  @ApiProperty({ required: true })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    stockZoneId: number;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @MaxLength(ValidateConst.DESCRIPTION.maxLength)
    note?: string;

  @Type(() => CreateExportTransactionItemDto)
  @ValidateNested()
  @ApiProperty({ type: [CreateExportTransactionItemDto] })
    transactionItems: CreateExportTransactionItemDto[];
}

export type UpdateExportTransactionParams = {
  stockZoneId: number;
  note?: string;
  transactionItems: CreateExportTransactionItemParams[];
};
