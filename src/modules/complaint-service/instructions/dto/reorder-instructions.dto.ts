import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsInt, Min, ValidateNested } from 'class-validator';
import { ValidateConst } from '@n-constants';

class InstructionOrderDto {
  @ApiProperty({ description: 'Instruction ID', example: 123 })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    instructionId: number;

  @ApiProperty({ description: 'New index position', example: 2 })
  @IsInt()
  @Min(0)
    index: number;
}

export class ReorderInstructionsDto {
  @ApiProperty({ description: 'Topic ID', example: 1 })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    topicId: number;

  @ApiProperty({ description: 'Role ID (titleId)', example: 1 })
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    roleId: number;

  @ApiProperty({ type: [InstructionOrderDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InstructionOrderDto)
    instructionOrders: InstructionOrderDto[];
}

export type ReorderInstructionsParams = {
  topicId: number;
  roleId: number;
  instructionOrders: Array<{ instructionId: number; index: number }>;
};


