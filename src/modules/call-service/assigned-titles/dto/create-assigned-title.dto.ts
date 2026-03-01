import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean, IsInt, IsNotEmpty, IsOptional,
  Min,
} from 'class-validator';

export class CreateAssignedTitleDto {
  @IsNotEmpty()
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    titleId: number;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
    isActive: boolean;
}

export type CreateAssignedTitleParams = {
  titleId: number;
  isActive: boolean;
};
