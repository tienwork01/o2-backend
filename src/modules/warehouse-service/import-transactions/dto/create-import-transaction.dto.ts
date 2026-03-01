import { ValidateConst } from '@n-constants';
import { IsAlphaNumericString, TransformRemark } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt, IsOptional, IsString, Length, MaxLength, Min,
  ValidateNested,
} from 'class-validator';
import { CreateImportTransactionItemDto, CreateImportTransactionItemParams } from './create-import-transaction-item.dto';

export class CreateImportTransactionDto {
  @IsOptional()
  @IsString()
  @TransformRemark()
  @IsAlphaNumericString()
  @Length(
    ValidateConst.CODE.minLength,
    ValidateConst.CODE.maxLength,
  )
  @ApiProperty({ required: false })
    code: string;

  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    requestId: number;

  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    stockZoneId: number;

  @IsOptional()
  @IsString()
  @MaxLength(ValidateConst.DESCRIPTION.maxLength)
  @ApiProperty({
    required: false,
  })
    note?: string;

  @Type(() => CreateImportTransactionItemDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [CreateImportTransactionItemDto] })
    transactionItems: CreateImportTransactionItemDto[];
}

export class CreateImportTransactionParams {
  code: string;

  requestId: number;

  stockZoneId: number;

  note?: string;

  transactionItems: CreateImportTransactionItemParams[];
}
