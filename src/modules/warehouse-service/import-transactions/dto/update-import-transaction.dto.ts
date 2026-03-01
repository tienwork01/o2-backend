import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt, IsOptional, IsString,
  MaxLength, Min,
  ValidateNested,
} from 'class-validator';
import { CreateImportTransactionItemDto, CreateImportTransactionItemParams } from './create-import-transaction-item.dto';

export class UpdateImportTransactionDto {
  @ApiProperty({ required: true })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    stockZoneId: number;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @MaxLength(ValidateConst.DESCRIPTION.maxLength)
    note?: string;

  @Type(() => CreateImportTransactionItemDto)
  @ValidateNested()
  @ApiProperty({ type: [CreateImportTransactionItemDto] })
    transactionItems: CreateImportTransactionItemDto[];
}

export type UpdateImportTransactionParams = {
  stockZoneId: number;
  note?: string;
  transactionItems: CreateImportTransactionItemParams[];
};
