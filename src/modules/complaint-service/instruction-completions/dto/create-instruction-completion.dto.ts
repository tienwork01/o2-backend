import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsNumber,
  Min,
} from 'class-validator';

export class CreateInstructionCompletionDto {
  @ApiProperty({ required: true, description: 'Complaint ID' })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    complaintId: number;

  @ApiProperty({ required: true, description: 'Instruction ID' })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    instructionId: number;

  @ApiProperty({ required: true, description: 'Role ID (titleId)' })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    roleId: number;
}

export type CreateInstructionCompletionParams = {
  platformId: number;
  complaintId: number;
  instructionId: number;
  instruction: string;
  roleId: number;
  completedBy: number;
  completedByName: string;
  isCompleted: boolean;
};

