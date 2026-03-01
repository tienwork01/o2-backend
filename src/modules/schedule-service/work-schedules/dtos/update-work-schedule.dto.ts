import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsBoolean } from 'class-validator';

export class UpdateWorkScheduleDto {
  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true, required: false })
    isBookable?: boolean;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true, required: false })
    isActive?: boolean;
}
