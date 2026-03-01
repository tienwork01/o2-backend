import { TransformRemark } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsBoolean,
  IsOptional,
} from 'class-validator';

export class CreateQueueTypeDto {
  @IsString()
  @IsNotEmpty()
  @TransformRemark()
  @ApiProperty({ example: 'Khám bác sĩ' })
    name: string;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
    showRequestedDoctor?: boolean;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
    showRequestedNursing?: boolean;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
    showPrintedStatus?: boolean;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
    showProductService?: boolean;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
    isActive: boolean;
}

export type CreateQueueTypeParams = {
  name: string;
  showRequestedDoctor?: boolean;
  showRequestedNursing?: boolean;
  showPrintedStatus?: boolean;
  showProductService?: boolean;
  isActive: boolean;
};
