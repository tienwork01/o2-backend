import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  Min,
  ValidateNested,
} from 'class-validator';
import { CreateExportTransactionItemDto } from '@n-modules/warehouse-service/export-transactions/dtos/create-export-transaction-item.dto';
import { CreateExportRequestDto } from './create-export-request.dto';

export class CreateExportRequestWithExportTransactionDto extends CreateExportRequestDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    stockZoneId: number;

  @Type(() => CreateExportTransactionItemDto)
  @ValidateNested()
  @ApiProperty({ type: [CreateExportTransactionItemDto] })
    transactionItems: CreateExportTransactionItemDto[];
}
