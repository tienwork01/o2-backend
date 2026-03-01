import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  Min,
  ValidateNested,
} from 'class-validator';
import { CreateImportTransactionItemDto } from '@n-modules/warehouse-service/import-transactions/dto/create-import-transaction-item.dto';
import { CreateImportRequestDto } from './create-import-request.dto';

export class CreateImportRequestWithImportTransactionDto extends CreateImportRequestDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    stockZoneId: number;

  @Type(() => CreateImportTransactionItemDto)
  @ValidateNested()
  @ApiProperty({ type: [CreateImportTransactionItemDto] })
    transactionItems: CreateImportTransactionItemDto[];
}
