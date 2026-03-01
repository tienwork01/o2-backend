import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt, IsOptional, IsString, Length, MaxLength, Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { IsAlphaNumericString, TransformRemark } from '@n-decorators';
import { CreateExportTransactionItemDto, CreateExportTransactionItemParams } from './create-export-transaction-item.dto';

export class CreateExportTransactionDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @TransformRemark()
  @IsAlphaNumericString()
  @Length(
    ValidateConst.CODE.minLength,
    ValidateConst.CODE.maxLength,
  )
    code: string;

  @ApiProperty({ required: true })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    requestId: number;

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
  @ValidateNested({ each: true })
  @ApiProperty({ type: [CreateExportTransactionItemDto] })
    transactionItems: CreateExportTransactionItemDto[];
}

export type CreateExportTransactionParams = {
  code: string;
  requestId: number;
  stockZoneId: number;
  note?: string;
  transactionItems: CreateExportTransactionItemParams[];
};
