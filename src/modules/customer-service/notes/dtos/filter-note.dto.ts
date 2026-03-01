import { SortOrder, ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray, IsBoolean, IsEnum,
  IsInt,
  IsNumber, IsOptional,
  Min,
} from 'class-validator';

export class FilterNoteDto {
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ example: 1, required: true })
    customerId: number;

  @TransformToArrayOfNumbers()
  @IsArray()
  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
  })
    creatorTitleIds?: number[];

  @TransformToArrayOfNumbers()
  @IsArray()
  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
  })
    receivedTitleIds?: number[];

  @TransformToArrayOfNumbers()
  @IsArray()
  @IsOptional()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: false,
  })
    creatorIds?: number[];

  @IsOptional()
  @ApiProperty({
    required: false,
  })
    sortBy?: string;

  @Transform(({ value }) => value.toLowerCase())
  @IsOptional()
  @IsEnum(SortOrder)
  @ApiProperty({
    required: false,
  })
    sortDirection?: string;

  @IsOptional()
  @TransformToBoolean()
  @IsBoolean()
  @ApiProperty({
    required: false,
  })
    byMe?: boolean;
}

export type FilterNoteParams = {
  customerId: number;
  creatorTitleIds?: number[];
  receivedTitleIds?: number[];
  creatorIds?: number[];
  sortBy?: string;
  sortDirection?: string;
  byMe?: boolean;
};
