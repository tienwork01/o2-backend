import { ValidateConst } from '@n-constants';
import { CreateRequestedStaffDto, CreateRequestedStaffParams } from '@n-modules/clinic-service/requested-staffs/dto/create-requested-staff.dto';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  Min, ValidateNested,
} from 'class-validator';
import { TransformToBoolean } from '@n-decorators';

export class UpdateVisitDto {
  @IsNotEmpty()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    branchId: number;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: true })
    productServiceId: number;

  @IsOptional()
  @Type(() => CreateRequestedStaffDto)
  @ValidateNested()
  @ApiProperty({
    type: CreateRequestedStaffDto,
    required: false,
  })
    requestedDoctor?: CreateRequestedStaffDto | null;

  @IsOptional()
  @Type(() => CreateRequestedStaffDto)
  @ValidateNested()
  @ApiProperty({
    type: CreateRequestedStaffDto,
    required: false,
  })
    requestedNursing?: CreateRequestedStaffDto | null;
}

export class UpdateVisitParams {
  branchId: number;

  productServiceId: number;

  requestedDoctor?: CreateRequestedStaffParams | null;

  requestedNursing?: CreateRequestedStaffParams | null;
}

export class UpdateIsPrintedDto {
  @IsNotEmpty()
  @TransformToBoolean()
  @ApiProperty({ required: true })
    isPrinted: boolean;
}
