import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsOptional } from 'class-validator';

export class FilterMessageDto extends PaginationParamsDto {
  @IsOptional()
  @IsArray()
  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => Number(item))
      : [Number(value)]))
  @ApiProperty({
    required: false,
    type: [Number],
  })
    complaintIds?: number[];
}

export type FilterMessageParams = {
  complaintId: number;
  page?: number;
  pageSize?: number;
};
