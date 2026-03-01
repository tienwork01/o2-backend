import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  Min,
} from 'class-validator';

export class ToggleProductPriceDto {
  @ApiProperty({ example: true })
  @IsNotEmpty()
  @IsBoolean()
    isActive: boolean;

  @Transform(({ value }) =>
    (Array.isArray(value)
      ? value.map((item: any) => Number(item))
      : [Number(value)]))
  @IsArray()
  @IsNotEmpty()
  @ArrayMinSize(1)
  @IsInt({ each: true })
  @Min(1, { each: true })
  @ApiProperty({
    required: true,
  })
    ids?: number[];

  @ApiProperty({
    required: false,
    example: 'override | strict',
    description: '(override | strict). The mode of operation. Can be "override" to replace existing data, or "strict" to throw an error if data exists.',
  })
  @IsOptional()
  @IsIn(['override', 'strict'], { message: 'Mode invalid' })
    mode: 'override' | 'strict';

  constructor() {
    this.mode = 'strict';
  }
}
