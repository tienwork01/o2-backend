import {
  IsEnum, IsInt, IsOptional, IsString, Min, ValidateIf,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ValidateConst } from '@n-constants';
import { NotificationChannel } from '@prisma/client';

export class TemplateParamDto {
  @IsString()
  @ApiProperty({ example: 'customer_name' })
    internalKey: string;

  @IsString()
  @ApiProperty({ example: '{{customer_name}}' })
    externalKey: string;
}

export class CreateNotificationTemplateDto {
  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, example: 'APPOINTMENT_REMINDER' })
    code?: string;

  @IsString()
  @ApiProperty({ required: true, example: 'LỊCH HẸN KHÁM DA' })
    name: string;

  @IsEnum(NotificationChannel)
  @ApiProperty({ required: true, enum: NotificationChannel })
    channel: NotificationChannel;

  @IsString()
  @ApiProperty({ required: true, example: 'LỊCH HẸN: Vào lúc {{appointment_from_hour}}, ngày {{appointment_date}}' })
    message: string;

  // Zalo specific fields
  @ValidateIf((o) => o.channel === NotificationChannel.ZALO)
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false, description: 'Required for ZALO channel' })
    zaloOaId?: number;

  // Email specific fields
  @ValidateIf((o) => o.channel === NotificationChannel.EMAIL)
  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, description: 'Email subject for EMAIL channel' })
    subject?: string;

  // Mobile App specific fields
  @ValidateIf((o) => o.channel === NotificationChannel.MOBILE)
  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, description: 'Notification title for MOBILE channel' })
    title?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, description: 'Image URL for notification template' })
    imageUrl?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, description: 'Light mode image URL for notification template (e.g., ZALO)' })
    imageLightUrl?: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ required: false, description: 'Dark mode image URL for notification template (e.g., ZALO)' })
    imageDarkUrl?: string;
}
