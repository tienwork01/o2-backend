import { Type } from 'class-transformer';
import {
  IsInt, IsNotEmpty, IsOptional, IsString, Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { ValidateConst } from '@n-constants';

export class MoveVisitDto {
  @IsNotEmpty()
  @Type(() => Number)
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    visitId: number;

  @IsNotEmpty()
  @Type(() => Number)
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    toQueueId: number;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true, example: 1 })
    servedStaffId: number;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: true, example: 'Admin' })
    servedStaffName: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: true })
    servedStaffPhone: string;
}

export class MoveVisitParams {
  visitId: number;

  toQueueId: number;

  servedStaffId?: number;

  servedStaffName?: string;

  servedStaffPhone?: string;
}
