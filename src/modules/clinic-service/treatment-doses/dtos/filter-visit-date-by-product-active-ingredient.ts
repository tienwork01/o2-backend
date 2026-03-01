import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNumber, IsOptional } from 'class-validator';

export class FilterVisitDateByProductActiveIngredientDto {
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ example: 1, required: true })
    customerId: number;

  @Transform(({ value }) => Number(value))
  @IsOptional()
  @IsNumber()
  @ApiProperty({ example: 1, required: true })
    visitId?: number;

  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ example: 1, required: true })
    productActiveIngredientId: number;
}
