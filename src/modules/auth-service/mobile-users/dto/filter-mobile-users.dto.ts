import { PaginationParamsDto } from '@n-dtos';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsOptional, IsString,
  Min,
} from 'class-validator';
import { MOBILE_USERS_TITLE_NAME, ValidateConst } from '@n-constants';

export class FilterMobileUsersDto extends PaginationParamsDto {
  @IsOptional()
  @IsString()
  @Transform(({ value }) => value?.trim())
  @ApiProperty({ required: false, example: 'Nguyen Van A' })
    search?: string;

  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
  @ApiProperty({ required: false })
    branchId?: number;
}

export type ITitleNameMobile = (typeof MOBILE_USERS_TITLE_NAME)[keyof typeof MOBILE_USERS_TITLE_NAME];
export type FilterMobileUserParams = {
  titleIds: number[];
  titleName: ITitleNameMobile;
  search?: string;
  branchId?: number;
};
