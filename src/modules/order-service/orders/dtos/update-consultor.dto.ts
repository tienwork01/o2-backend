import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString, Min,
} from 'class-validator';

export class UpdateConsultorDto {
  @ApiProperty({ example: '1' })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    id: number;

  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @IsOptional()
  @ApiProperty({ required: false })
    consultorId?: number;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false })
    consultorName?: string;
}
