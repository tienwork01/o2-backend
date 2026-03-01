import { ApiProperty, PickType } from '@nestjs/swagger';
import { CallTaskStatus, CallTaskType } from '@prisma/client';
import { IsBoolean, IsNotEmpty } from 'class-validator';
import { CreateCallTaskDto } from './create-call-task.dto';

export class UpdateCallTaskDto extends PickType(CreateCallTaskDto, ['branchId', 'picId', 'picName', 'status', 'type', 'deadline', 'note'] as const) { }

export type UpdateCallTaskParams = {
  branchId?: number;
  picId?: number;
  picName?: string;
  status?: CallTaskStatus;
  type?: CallTaskType;
  deadline?: Date;
  note?: string;
  isActive?: boolean;
};

export class ToggleCallTaskDto {
  @ApiProperty({ example: true })
  @IsNotEmpty()
  @IsBoolean()
    isActive: boolean;
}
