import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsNumber, IsOptional, IsString, Min,
} from 'class-validator';

export class UpdateServiceUsageCreatorDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    creatorId?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
    creatorName?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    creatorTitleId?: number;
}
