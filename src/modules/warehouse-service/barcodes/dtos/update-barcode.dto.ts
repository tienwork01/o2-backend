import { parseToISODate } from '@n-utils';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty, IsString,
} from 'class-validator';

export class UpdateBarcodeDto {
  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    example: '643719',
    required: true,
  })
    lotNumber: string;

  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'from'))
  @ApiProperty({
    required: true,
    type: Date,
  })
    mfgDate: Date;

  @IsNotEmpty()
  @Transform(({ value }) => parseToISODate(value, 'to'))
  @ApiProperty({
    required: true,
    type: Date,
  })
    expDate: Date;

  // Change request CLN-5869
  @IsNotEmpty()
  @IsString()
  @ApiProperty({
    required: true,
    type: String,
  })
    barcode: string;
}

export class UpdateBarcodeParams {
  lotNumber: string;

  mfgDate: Date;

  expDate: Date;

  // Change request CLN-5869
  barcode: string;
}
