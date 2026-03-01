import { OTP_CODE_LENGTH, ValidateConst } from '@n-constants';
import { parseToISODate } from '@n-utils';
import { ApiProperty, OmitType } from '@nestjs/swagger';
import { NotificationSenderType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Min,
} from 'class-validator';

export enum NotificationType {
  APPOINTMENT_DUE = 'APPOINTMENT_DUE',
  REVIEW = 'REVIEW',
  OTP = 'OTP',
}

export enum NotificationMethod {
  ZALO = 'ZALO',
  SMS = 'SMS',
}

export class CreateNotificationBaseV2Dto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    receiverId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    receiverName: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    receiverPhone: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: true })
    receiverEmail?: string;

  @IsNotEmpty()
  @IsEnum(NotificationType)
  @ApiProperty({
    required: true,
    enum: NotificationType,
  })
    type: NotificationType;
}

export class CreateNotificationDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    receiverId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    receiverName: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    receiverPhone: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: true })
    receiverEmail?: string;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    visitId: number;

  @IsOptional()
  @IsEnum(NotificationType)
  @ApiProperty({
    required: true,
    enum: NotificationType,
  })
    type?: NotificationType;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    message?: string;

  @IsOptional()
  @IsEnum(NotificationMethod)
  @ApiProperty({ required: false })
    method?: NotificationMethod;
}

export class CreateAppointmentNotificationDto extends CreateNotificationDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    appointmentId: number;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    nurseId?: number;
}

export class CreateNotificationBaseDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    platformId: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    receiverId: number;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    receiverName: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    receiverPhone: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    receiverEmail?: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    message: string;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    templateId: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    referenceCode?: string;

  @IsNotEmpty()
  @IsEnum(NotificationSenderType)
  @ApiProperty({
    required: true,
    enum: NotificationSenderType,
  })
    senderType: NotificationSenderType;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    senderId?: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: true })
    senderName ?: string;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    senderTitleId?: number;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    appointmentId?: number;
}

export class CreateNotificationForReExaminationDto
  extends OmitType(
    CreateNotificationBaseDto,
    ['referenceCode', 'senderType', 'senderId', 'senderName', 'senderTitleId'] as const,
  ) {
  @ApiProperty({ example: '2021-01-01' })
  @Transform(({ value }) => (value ? parseToISODate(value) : null))
  @IsOptional()
    reExaminationDate?: Date;
}

export class CreateNotificationForOTPRequestDto
  extends CreateNotificationBaseV2Dto {
  @IsNotEmpty()
  @IsString()
  @Length(OTP_CODE_LENGTH, OTP_CODE_LENGTH)
  @ApiProperty({ required: true })
    otp: string;
}
