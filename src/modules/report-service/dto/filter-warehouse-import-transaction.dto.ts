import { ValidateConst } from '@n-constants';
import { PaginationParamsDto } from '@n-dtos';
import { parseToISODate } from '@n-utils/common.util';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  Min,
} from 'class-validator';
import { TransformToArrayOfNumbers } from '@n-decorators';

export class FilterImportTransactionDto extends PaginationParamsDto {
  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    wareHouseIds?: number[];

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm từ ngày DD/MM/YYYY',
  })
    from?: Date;

  @IsOptional()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm đến ngày DD/MM/YYYY',
  })
    to?: Date;
}

export type FilterImportTransactionParams = {
  wareHouseIds?: number[];
  from?: Date;
  to?: Date;
};
