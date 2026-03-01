import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Min, IsInt, IsOptional } from 'class-validator';

export class CreateVisitComplaintDto {
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    visitId?: number;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    visitMovementId?: number;
}
