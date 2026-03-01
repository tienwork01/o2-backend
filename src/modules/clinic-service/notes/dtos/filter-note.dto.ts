import { ValidateConst } from '@n-constants';
import { TransformToBoolean } from '@n-decorators';
import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  Min,
  ValidateIf,
} from 'class-validator';

export class FilterNoteDto extends PaginationParamsDto {
  @IsOptional()
  @ValidateIf((val) => val.visitId)
  @Transform(({ value }) => (value ? Number(value) : undefined))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: false,
  })
    visitId?: number;

  @IsOptional()
  @ValidateIf((val) => val.customerId)
  @Transform(({ value }) => (value ? Number(value) : undefined))
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: false,
  })
    customerId?: number;

  @IsOptional()
  @TransformToBoolean()
  @IsBoolean()
  @ApiProperty({
    required: false,
  })
    byMe?: boolean;

  constructor() {
    super();
    this.byMe = false;
  }
}

export type FilterNoteParams = {
  customerId?: number;
  visitId?: number;
  page?: number;
  pageSize?: number;
  byMe?: boolean;
  receivedTitleIds?: number[];
};
