import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString } from 'class-validator';

export class CreateParticipantWithAppointmentDto {
  @IsNumber()
  @ApiProperty()
    titleId: number;

  @IsNumber()
  @ApiProperty()
    staffId: number;

  @IsString()
  @ApiProperty()
    staffName: string;

  @IsString()
  @ApiProperty()
    staffPhone: string;

  @IsString()
  @ApiProperty()
    staffAvatarUrl: string;
}
