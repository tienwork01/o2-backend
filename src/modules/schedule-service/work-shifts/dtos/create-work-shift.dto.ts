import { TransformTimeToDate } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean, IsNotEmpty,
} from 'class-validator';

export class CreateWorkShiftDto {
  @ApiProperty({ example: '08:30:00', description: 'The start time of the work shift.' })
  @IsNotEmpty()
  @TransformTimeToDate()
    start: Date;

  @ApiProperty({ example: '09:30:00', description: 'The end time of the work shift.' })
  @IsNotEmpty()
  @TransformTimeToDate()
    end: Date;

  @ApiProperty({
    example: true,
    description: 'Boolean value indicating whether to enable (true) or disable (false) the tier.',
  })
  @IsNotEmpty()
  @IsBoolean()
    isActive: boolean;
}

export class CreateWorkShiftParams {
  start: Date;

  end: Date;

  isActive: boolean;
}
