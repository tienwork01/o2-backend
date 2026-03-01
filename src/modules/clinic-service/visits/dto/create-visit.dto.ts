import { ValidateConst } from '@n-constants';
import { CreateRequestedStaffDto, CreateRequestedStaffParams } from '@n-modules/clinic-service/requested-staffs/dto/create-requested-staff.dto';
import { ApiProperty } from '@nestjs/swagger';
import { AppointmentStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt, IsNotEmpty,
  IsOptional,
  IsString, Min, ValidateNested,
} from 'class-validator';

export class CreateVisitDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    customerId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    customerName: string;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    branchId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    customerPhone: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    referenceCode?: string;

  @IsNotEmpty()
  @IsEnum(AppointmentStatus)
  @ApiProperty({ required: true, enum: AppointmentStatus })
    appointmentStatus: AppointmentStatus;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    productServiceId?: number;

  @Type(() => CreateRequestedStaffDto)
  @ValidateNested()
  @ApiProperty({
    type: CreateRequestedStaffDto,
    required: false,
  })
    requestedDoctor?: CreateRequestedStaffDto;

  @Type(() => CreateRequestedStaffDto)
  @ValidateNested()
  @ApiProperty({
    type: CreateRequestedStaffDto,
    required: false,
  })
    requestedNursing?: CreateRequestedStaffDto;
}

export class CreateVisitParams {
  branchId: number;

  customerId: number;

  customerName: string;

  customerPhone: string;

  referenceCode?: string;

  appointmentStatus: AppointmentStatus;

  productServiceId?: number;

  requestedDoctor?: CreateRequestedStaffParams;

  requestedNursing?: CreateRequestedStaffParams;
}
