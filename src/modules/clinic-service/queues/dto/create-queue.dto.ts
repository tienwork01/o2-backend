import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  IsInt,
  Min,
  ValidateNested,
  IsArray,
  IsOptional,
} from 'class-validator';
import { CreateQueueStaffDto } from '@n-modules/clinic-service/queue-staffs/dto/create-queue-staff.dto';
import { TransformRemark } from '@n-decorators';
import { QueueRuleDto } from './queue-rule.dto';

export class CreateQueueDto {
  @IsString()
  @IsNotEmpty()
  @TransformRemark()
  @ApiProperty({ example: 'Khám bác sĩ 1' })
    name: string;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    branchId: number;

  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: true,
    type: Number,
  })
    typeId: number;

  @Type(() => CreateQueueStaffDto)
  @ValidateNested({ each: true })
  @ApiProperty({ type: [CreateQueueStaffDto] })
    queueStaffs: CreateQueueStaffDto[];

  @IsNotEmpty()
  @IsInt()
  @ApiProperty({
    required: true,
    type: Number,
  })
    averageReceptionTimeWithExam: number;

  @IsNotEmpty()
  @IsInt()
  @ApiProperty({
    required: true,
    type: Number,
  })
    averageReceptionTimeWithoutExam: number;

  @IsNotEmpty()
  @IsInt()
  @ApiProperty({
    required: true,
    type: Number,
  })
    maxWaitingTime: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QueueRuleDto)
  @ApiProperty({ type: [QueueRuleDto], required: false })
    rules?: QueueRuleDto[];
}
