import { ValidateConst } from '@n-constants';
import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  Min,
  ValidateIf,
} from 'class-validator';

export class FilterNoteDto extends PaginationParamsDto {
  @IsOptional()
  @ValidateIf((val) => val.customerId)
  @Transform(({ value }) => (value ? Number(value) : undefined))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: false,
  })
    customerId?: number;
}

export type FilterNoteParams = {
  customerId?: number;
  page?: number;
  pageSize?: number;
};
