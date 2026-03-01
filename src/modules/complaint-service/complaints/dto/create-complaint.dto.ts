import { ValidateConst } from '@n-constants';
import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { ComplaintType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsNumber,
  Min,
  IsString,
  IsArray,
  IsDate,
  IsNotEmpty,
} from 'class-validator';

export class CreateComplaintDto {
  @ApiProperty({ required: true })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    customerId: number;

  @ApiProperty({ enum: ComplaintType })
  @IsString()
    type: ComplaintType;

  @ApiProperty({ required: true })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    branchId: number;

  @ApiProperty({ required: true })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    titleId: number;

  @ApiProperty({ example: 'title name' })
  @IsOptional()
  @IsString()
    titleName?: string;

  @ApiProperty({ type: [Number] })
  @IsArray()
  @IsNumber({}, { each: true })
    topicIds?: number[];

  @ApiProperty({ })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    levelId?: number;

  @ApiProperty({ })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    statusId?: number;

  @ApiProperty({ })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    contactSourceId?: number;

  @ApiProperty({ })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    departmentId?: number;

  @ApiProperty({ required: true })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    staffId: number;

  @ApiProperty({ example: 'vấn đề' })
  @IsOptional()
  @IsString()
    issue: string;

  @ApiProperty({ example: 'hướng giải quyết' })
  @IsOptional()
  @IsString()
    solution?: string;

  @IsOptional()
  @ApiProperty({ required: false, type: [String] })
    images?: string[];

  @ApiProperty({ })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    scopeId?: number;

  @ApiProperty({ })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    rating?: number;

  @ApiProperty({ })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    groupTopicId?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    processorId?: number;

  @ApiProperty({ required: true })
  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value))
  @IsDate()
    complaintDate: Date;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    visitId?: number;
}

export type CreateComplaintParams = {
  customerId?: number;
  type?: ComplaintType;
  branchId?: number;
  titleId?: number;
  titleName?: string;
  topicIds?: number[];
  levelId?: number;
  statusId?: number;
  contactSourceId?: number;
  departmentId?: number;
  staffId?: number;
  issue?: string;
  solution?: string;
  images?: string[];
  creatorId?: number;
  scopeId?: number;
  rating?: number;
  groupTopicId?: number;
  processorId?: number;
  complaintDate: Date;
  visitId?: number;
};
