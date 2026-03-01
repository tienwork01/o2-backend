import { PartialType, OmitType } from '@nestjs/mapped-types';
import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional, Min } from 'class-validator';
import { Transform } from 'class-transformer';
import { parseToISODate } from '@n-utils';
import { ValidateConst } from '@n-constants';
import { CreateLeadDto } from './create-lead.dto';

export class UpdateLeadDto extends PartialType(
  OmitType(CreateLeadDto, [
    // 'name',
  ] as const),
) {
  @IsOptional()
  @Transform(({ value }) => parseToISODate(value))
  @ApiProperty({
    required: false,
    description: 'Tìm kiếm bắt đầu áp dụng',
    // example: '24-01-2024',
  })
    followUpAt?: Date;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({
    required: false,
    description: 'Trạng thái',
    example: 1,
  })
    statusId?: number;
}
