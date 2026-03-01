import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
} from 'class-validator';

export class UpdateLoyaltyPointDto {
  @ApiProperty({ example: true })
  @IsNotEmpty()
  @IsBoolean()
    isActive: boolean;

  @ApiProperty({
    required: false,
    example: 'override | strict',
    description: '(override | strict). The mode of operation. Can be "override" to replace existing data, or "strict" to throw an error if data exists.',
  })
  @IsOptional()
  @IsIn(['override', 'strict'], { message: 'Mode invalid' })
    mode: 'override' | 'strict';

  constructor() {
    this.mode = 'strict';
  }
}
