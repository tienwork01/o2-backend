import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString, Min,
} from 'class-validator';

export class UpdateStaffVisitMovementDto {
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    servedStaffId?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    servedStaffName?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    servedStaffPhone?: string;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    servedStaffTitleId?: number;
}

export class UpdateStaffVisitMovementParams {
  servedStaffId?: number;

  servedStaffName?: string;

  servedStaffTitleId?: number;

  servedStaffPhone?: string;
}
