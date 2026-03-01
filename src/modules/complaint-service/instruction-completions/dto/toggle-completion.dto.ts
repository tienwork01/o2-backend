import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class ToggleCompletionDto {
  @ApiProperty({ required: true, description: 'Completion status' })
  @IsBoolean()
    isCompleted: boolean;
}

