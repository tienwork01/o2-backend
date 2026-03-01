import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsNotEmpty } from 'class-validator';

export class UpdateLeadOnReadinessAssessmentDto {
  @IsNotEmpty()
  @IsInt()
  @ApiProperty({ example: 1, required: true })
    readinessCriteriaId: number;

  @IsNotEmpty()
  @IsInt()
  @ApiProperty({ example: 1, required: true })
    readinessLevelId: number;

  @IsNotEmpty()
  @IsBoolean()
  @ApiProperty({ example: true, required: true })
    isActive: boolean;

  constructor() {
    this.isActive = true;
  }
}
