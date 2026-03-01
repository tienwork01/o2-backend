import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, Min } from 'class-validator';

export class UpdateLeadOnAcneAssessmentDto {
  @ApiProperty({ example: 123 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    acneLocationId: number;

  @ApiProperty({ example: 123 })
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    lesionId: number;

  @IsOptional()
  @IsBoolean()
  @ApiProperty({ example: true, required: false })
    isActive?: boolean;

  constructor() {
    this.isActive = true;
  }
}
