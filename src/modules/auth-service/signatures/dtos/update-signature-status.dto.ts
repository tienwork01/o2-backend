import { TransformToBoolean } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
} from 'class-validator';

export class UpdateSignatureStatusDto {
  @IsNotEmpty()
  @TransformToBoolean()
  @ApiProperty({
    required: true,
    example: true,
  })
    isActive: boolean;
}
