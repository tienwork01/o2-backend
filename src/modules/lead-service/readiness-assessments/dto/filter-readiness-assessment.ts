import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional } from 'class-validator';

export class FilterReadinessAssessmentDto extends PaginationParamsDto {
  @IsOptional()
  @IsInt()
  @ApiProperty({ required: false })
    leadId?: number;

  @IsOptional()
  @IsInt()
  @ApiProperty({ required: false })
    readinessCriteriaId?: number;
}
