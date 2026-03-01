import { ValidateConst } from '@n-constants';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsNumber, IsOptional, IsString, Min,
} from 'class-validator';

export class ImportComplaintDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
    customerId: number;

  @ApiProperty({ example: 'Khiếu nại' })
  @IsString()
    type: string;

  @ApiProperty({ })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    branchId?: number;

  @ApiProperty({ })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    levelId?: number;

  @ApiProperty({ })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    titleId?: number;

  @ApiProperty({ type: [Number] })
  @IsArray()
  @IsNumber({}, { each: true })
    topicIds?: number[];

  @ApiProperty({ })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    departmentId?: number;

  @ApiProperty({ required: true })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    staffId: number;

  @ApiProperty({ example: 'Nguyễn văn A' })
  @IsString()
    staffName: string;

  @ApiProperty({ })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    processorId?: number;

  @ApiProperty({ example: 'Nguyễn văn B' })
  @IsOptional()
  @IsString()
    processorName?: string;

  @ApiProperty({ example: 'Phản ảnh vấn đề' })
  @IsString()
    issue: string;

  @IsOptional()
  @ApiProperty({ required: false, type: [String] })
    images?: string[];

  @ApiProperty({ example: 'Hướng xử lý' })
  @IsString()
    solution: string;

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
    scopeId?: number;

  @ApiProperty({ })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    rating?: number;

  @ApiProperty({ })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    groupTopicId?: number;

  @ApiProperty({})
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    creatorId: number;

  @ApiProperty({ example: 'Nguyễn văn A' })
  @IsString()
    creatorName: string;

  @ApiProperty({ example: '2024-08-21' })
  @IsString()
    createdAt: string;

  @ApiProperty({ })
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    visitId?: number;
}

export type ImportComplaintParams = {
  customerId: number;
  type?: string;
  branchId?: number;
  levelId?: number;
  titleId?: number;
  topicIds?: number[];
  departmentId?: number;
  staffId?: number;
  staffName?: string;
  issue?: string;
  images?: string[];
  solution?: string;
  statusId?: number;
  contactSourceId?: number;
  scopeId?: number;
  rating?: number;
  groupTopicId?: number;
  creatorId?: number;
  creatorName?: string;
  complaintDate?: string;
  processorId?: number;
  processorName?: string;
  visitId?: number;
};
