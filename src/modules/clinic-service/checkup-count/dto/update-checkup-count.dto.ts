import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsInt,
  Min,
} from 'class-validator';

export class UpdateCheckupCountDto {
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: false,
    type: Number,
  })
    prioritizedCheckupCount?: number;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
    isActive?: boolean;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ example: 1 })
    branchId?: number;
}
