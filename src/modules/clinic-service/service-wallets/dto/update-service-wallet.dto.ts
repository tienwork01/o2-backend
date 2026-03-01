import { ValidateConst } from '@n-constants';
import { TransformToArrayOfNumbers, TransformToBoolean } from '@n-decorators';
import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDefined,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class UpdateServiceWalletDto {
  @IsNotEmpty()
  @TransformToArrayOfNumbers()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({
    required: true,
    isArray: true,
  })
    ids?: number[];

  @IsNotEmpty()
  @TransformToBoolean()
  @ApiProperty({ required: true, example: true })
    isUsable?: boolean;
}

export class UpdateServiceWalletAdviceNurseDto {
  @IsString()
  @ApiProperty({ required: true, example: 'string' })
    adviceNurse?: string;
}

export class UpdateDoctorNotesDto {
  @Transform(({ value }) => Number(value))
  @IsNumber()
  @ApiProperty({ example: 1, required: true })
    productId: number;

  @IsString()
  @ApiProperty({ required: true, example: 'string' })
    doctorNotes?: string;
}

export class UpdateServiceWalletDoctorNotesDto {
  @IsNotEmpty()
  @ApiProperty({ required: true, example: 'string' })
    prescriptionCode?: string;

  @ValidateNested()
  @IsDefined()
  @Type(() => UpdateDoctorNotesDto)
  @ApiProperty({ type: [UpdateDoctorNotesDto] })
    items: UpdateDoctorNotesDto[];
}
