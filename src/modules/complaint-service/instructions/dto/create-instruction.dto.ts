import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsNumber,
  Min,
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
} from 'class-validator';

export class CreateInstructionDto {
  @ApiProperty({ required: true, description: 'Branch ID' })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    branchId: number;

  @ApiProperty({ required: true, description: 'Title ID (Role ID)' })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    titleId: number;

  @ApiProperty({ required: true, description: 'Topic ID' })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    topicId: number;

  @ApiProperty({ required: true, description: 'Role ID (alias for titleId)' })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    roleId: number;

  @ApiProperty({ required: true, description: 'Instruction content' })
  @IsString()
  @IsNotEmpty()
    instruction: string;

  @ApiProperty({ required: false, description: 'Display index', default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
    index?: number;

  @ApiProperty({ required: false, description: 'Active status', default: true })
  @IsOptional()
  @IsBoolean()
    isActive?: boolean;
}

export type CreateInstructionParams = {
  platformId: number;
  branchId: number;
  titleId: number;
  topicId: number;
  instruction: string;
  index?: number;
  isActive?: boolean;
};
