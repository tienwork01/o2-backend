import { ValidateConst } from '@n-constants';
import { TransformToAnyArray, TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { ApiProperty, PickType } from '@nestjs/swagger';
import { VisitMovementStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Min,
} from 'class-validator';

export class FilterCoordinationDto {
  @IsInt()
  @IsNotEmpty()
  @Type(() => Number)
  @ApiProperty({
    required: true,
  })
    branchId: number;

  @IsOptional()
  @IsBoolean()
  @TransformToBoolean()
  @ApiProperty({ required: false })
    isHidden: boolean;

  @IsString()
  @IsOptional()
  @ApiProperty({
    required: false,
  })
    search: string;

  @IsOptional()
  @TransformToAnyArray()
  @IsEnum(VisitMovementStatus, { each: true })
  @IsArray()
  @ApiProperty({ required: false, type: VisitMovementStatus, isArray: true })
    arrivalStatuses: VisitMovementStatus[];

  @IsOptional()
  @IsBoolean({ each: true })
  @TransformToBoolean({ each: true })
  @ApiProperty({ required: false, isArray: true, type: Boolean })
    assignedStaff: boolean[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({ required: false, isArray: true })
    queueIds: number[];

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({ required: false, isArray: true })
    queueTypeIds: number[];
}

export class FilterMyQueueDto extends PickType(FilterCoordinationDto, ['branchId', 'search'] as const) { }

export class FilterCoordinationParams {
  branchId: number;

  isHidden?: boolean;

  search?: string;

  arrivalStatuses?: VisitMovementStatus[];

  assignedStaff?: boolean[];

  queueIds?: number[];

  queueTypeIds?: number[];
}
