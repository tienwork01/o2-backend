import { IsBoolean, IsOptional } from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { CreateNotificationTemplateDto } from './create-notification-template.dto';

export class UpdateNotificationTemplateDto extends PartialType(CreateNotificationTemplateDto) {
  @IsOptional()
  @IsBoolean()
  @ApiProperty({ required: false })
    isActive?: boolean;
}
