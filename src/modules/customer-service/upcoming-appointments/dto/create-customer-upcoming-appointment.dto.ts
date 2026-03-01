import { TransformTimeToDate } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
} from 'class-validator';

export class CreateCustomerUpcomingAppointmentDto {
  @ApiProperty()
  @IsInt()
    platformId: number;

  @ApiProperty()
  @IsInt()
    customerId: number;

  @Transform(({ value }) => new Date(value))
  @IsNotEmpty()
  @ApiProperty()
    date: Date;

  @ApiProperty()
  @IsOptional()
  @IsInt()
    shiftId?: number;

  @ApiProperty()
  @IsNotEmpty()
  @TransformTimeToDate()
    shiftStart?: Date;

  @ApiProperty()
  @IsNotEmpty()
  @TransformTimeToDate()
    shiftEnd: Date;
}

export type CreateCustomerUpcomingAppointmentParams = {
  platformId: number;
  customerId: number;
  date: Date;
  shiftId: number;
  shiftStart: Date;
  shiftEnd: Date;
};
