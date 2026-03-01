import { ApiProperty, PartialType } from '@nestjs/swagger';
import { UpdateQueueStaffDto } from '@n-modules/clinic-service/queue-staffs/dto/update-queue-staff.dto';
import { Type } from 'class-transformer';
import { IsBoolean, IsOptional, ValidateNested } from 'class-validator';
import { CreateQueueDto } from './create-queue.dto';

export class UpdateQueueDto extends PartialType(CreateQueueDto) {
  @Type(() => UpdateQueueStaffDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [UpdateQueueStaffDto] })
    queueStaffs: UpdateQueueStaffDto[];

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
    isDefault: boolean;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
    isActive: boolean;
}
