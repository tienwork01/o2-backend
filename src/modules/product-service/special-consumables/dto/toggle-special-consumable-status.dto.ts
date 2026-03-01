import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
} from 'class-validator';

export class ToggleSpecialConsumableStatusDto {
  @ApiProperty({ example: true })
  @IsNotEmpty()
  @IsBoolean()
    isActive: boolean;
}
