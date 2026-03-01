import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsInt,
  IsOptional,
  Min,
  IsString,
} from 'class-validator';
import { Type } from 'class-transformer';

export class FilterInstructionDto {
  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false, example: 1 })
    branchId?: number;

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @ApiProperty({
    required: false,
    description: 'Filter by multiple topic IDs',
    type: [Number],
    example: ['1', '2', '3'],
  })
    topicIds?: number[];

  @IsOptional()
  @Type(() => Number)
  @ApiProperty({
    required: false,
    description: 'Role ID (titleId)',
    example: 1,
  })
    roleId?: number;

  @IsOptional()
  @TransformToBoolean()
  @ApiProperty({
    required: false,
    description: 'Active status',
    example: true,
  })
    isActive?: boolean;

  @IsOptional()
  @IsString()
  @ApiProperty({
    required: false,
    description: 'Search instruction content',
    example: 'customer service',
  })
    search?: string;
}

export type FilterInstructionParams = {
  platformId: number;
  branchId?: number;
  topicIds?: number[];
  roleId?: number;
  isActive?: boolean;
  search?: string;
};
