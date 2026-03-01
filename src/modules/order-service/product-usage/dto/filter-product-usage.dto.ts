import { SortOrder, ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray, IsEnum, IsIn, IsInt, IsOptional,
  Min,
} from 'class-validator';

export class FilterProductUsageDto extends PaginationParamsDto {
  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
    isArray: true,
    type: Number,
  })
    routineIds?: number[];

  @IsOptional()
  @IsIn(['routine', 'productName', 'sellingPrice', 'usedDays', 'buyCount', 'lastPaymentDate'])
  @ApiProperty({
    required: false,
    description: 'routine | productName | sellingPrice | usedDays | buyCount | lastPaymentDate',
  })
    sortBy?: string;

  @Transform(({ value }) => value.toLowerCase())
  @IsOptional()
  @IsEnum(SortOrder)
  @ApiProperty({
    required: false,
  })
    sortDirection?: string;
}
