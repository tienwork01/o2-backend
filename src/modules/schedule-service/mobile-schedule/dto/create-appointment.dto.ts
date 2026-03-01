import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsInt, IsString, ValidateNested,
  IsOptional,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { CreateParticipantWithAppointmentDto } from '@n-modules/schedule-service/appointments/dto/create-participant.dto';

export class CreateAppointmentDto {
  @IsInt()
  @ApiProperty()
    branchId: number;

  @IsInt()
  @ApiProperty()
    productServiceId: number;

  @Transform(({ value }) => new Date(value))
  @IsNotEmpty()
  @ApiProperty({ example: '2024-01-01' })
    date: Date;

  @IsInt()
  @ApiProperty()
    shiftId: number;

  @Type(() => CreateParticipantWithAppointmentDto)
  @ValidateNested()
  @ApiProperty({ type: [CreateParticipantWithAppointmentDto] })
    participants: CreateParticipantWithAppointmentDto[];

  @ApiProperty()
  @IsOptional()
  @IsString()
    note?: string;
}
