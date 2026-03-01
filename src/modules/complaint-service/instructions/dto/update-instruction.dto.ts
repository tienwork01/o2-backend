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

export class UpdateInstructionDto {
  @ApiProperty({ required: false, description: 'Branch ID' })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    branchId?: number;

  @ApiProperty({ required: false, description: 'Title ID (Role ID)' })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    titleId?: number;

  @ApiProperty({ required: false, description: 'Topic ID' })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    topicId?: number;

  @ApiProperty({ required: false, description: 'Role ID (alias for titleId)' })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    roleId?: number;

  @ApiProperty({ required: false, description: 'Instruction content' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
    instruction?: string;

  @ApiProperty({ required: false, description: 'Display index' })
  @IsOptional()
  @IsNumber()
  @Min(0)
    index?: number;

  @ApiProperty({ required: false, description: 'Active status' })
  @IsOptional()
  @IsBoolean()
    isActive?: boolean;
}

export type UpdateInstructionParams = {
  branchId?: number;
  titleId?: number;
  topicId?: number;
  instruction?: string;
  index?: number;
  isActive?: boolean;
};
