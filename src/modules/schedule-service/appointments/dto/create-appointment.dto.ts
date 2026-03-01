import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsInt, IsString, ValidateNested,
  Min,
  IsOptional,
  IsNumber,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ValidateConst } from '@n-constants';
import { CreateParticipantWithAppointmentDto } from './create-participant.dto';

class Creator {
  @IsNumber()
  @IsOptional()
  @ApiProperty()
  id?: number;

  @IsString()
  @IsOptional()
  @ApiProperty()
  name?: string;

  @IsString()
  @IsOptional()
  @ApiProperty()
  phone?: string;

  @IsString()
  @IsOptional()
  @ApiProperty()
  avatarUrl?: string;
}

export class CreateAppointmentDto {
  @IsInt()
  @ApiProperty()
  customerId: number;

  @IsString()
  @ApiProperty()
  customerPhone: string;

  @IsString()
  @ApiProperty()
  customerName: string;

  @IsString()
  @ApiProperty()
  customerAvatarUrl: string;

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

  @IsInt()
  @ApiProperty()
  statusId: number;

  @Type(() => CreateParticipantWithAppointmentDto)
  @ValidateNested()
  @ApiProperty({ type: [CreateParticipantWithAppointmentDto] })
  participants: CreateParticipantWithAppointmentDto[];

  @ApiProperty()
  @IsOptional()
  @IsString()
  note?: string;

  @Type(() => Creator)
  @ValidateNested()
  @ApiProperty({ type: Creator })
  creator?: Creator;
}

export class CreateAppointmentWithSettingDto extends CreateAppointmentDto {
  @IsInt()
  @ApiProperty()
  @Min(ValidateConst.OBJECT_ID.min)
  parentId: number;
}
