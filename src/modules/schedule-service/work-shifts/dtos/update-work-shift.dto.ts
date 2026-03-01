import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty } from 'class-validator';

export class UpdateWorkShiftDto {
  @ApiProperty({
    example: true,
    description: 'Boolean value indicating whether to enable (true) or disable (false) the tier.',
  })
  @IsNotEmpty()
  @IsBoolean()
    isActive: boolean;
}
