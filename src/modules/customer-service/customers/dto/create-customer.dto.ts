import { ValidateConst } from '@n-constants';
import { parseToISODate } from '@n-utils';
import { ApiProperty, IntersectionType } from '@nestjs/swagger';
import { NotificationType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty, IsNumber, IsOptional, IsString,
  Min,
} from 'class-validator';
import { TransformToArrayOfNumbers } from '@n-decorators';
import { CreatorInfoDto } from './creator-info.dto';

export class CreateCustomerDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    id?: number;

  @ApiProperty({ example: 'Customer 1' })
  @IsNotEmpty()
  @IsString()
    name: string;

  @ApiProperty({ example: '0123456789' })
  @IsNotEmpty()
  @IsString()
    phone: string;

  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsNumber()
    groupId: number;

  @ApiProperty()
  @IsOptional()
  @IsString()
    avatarUrl?: string;

  // @ApiProperty({ example: 1 })
  // @IsOptional()
  // @IsNumber()
  //   tierId: number;

  @ApiProperty({ example: 'example@gmail.com' })
  @IsOptional()
    email?: string;

  @ApiProperty({ example: '2021-01-01' })
  @Transform(({ value }) => (value ? parseToISODate(value) : null))
  @IsOptional()
    studentDueDate?: Date;

  @ApiProperty({ example: '0123456789' })
  @IsOptional()
  @IsString()
    identificationNumber?: string;

  @ApiProperty({ example: 'Male' })
  @IsOptional()
  @IsString()
    sex?: string;

  @ApiProperty({ example: '2021-01-01' })
  @Transform(({ value }) => (value ? parseToISODate(value) : null))
  @IsOptional()
    birth?: Date;

  @ApiProperty({ example: 'Hà Nội' })
  @IsOptional()
  @IsString()
    province?: string;

  @ApiProperty({ example: 'Hà Nội' })
  @IsOptional()
  @IsString()
    district?: string;

  @ApiProperty({ example: 'Hà Nội' })
  @IsOptional()
  @IsString()
    ward?: string;

  @ApiProperty({ example: 'Hà Nội' })
  @IsOptional()
  @IsString()
    address?: string;

  @ApiProperty({ example: 'password' })
  @IsOptional()
  @IsString()
    appPassword: string;

  @ApiProperty({ example: true })
  @IsOptional()
  @IsBoolean()
    isActive?: boolean;

  @IsOptional()
  @ApiProperty({ required: null, type: [String] })
    images?: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    referrerCustomerId?: number;

  @ApiProperty({ required: true })
  @IsNotEmpty()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    contactChannelId: number;

  @ApiProperty({ required: true })
  @IsNotEmpty()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    companySourceId: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(ValidateConst.OBJECT_ID.min)
    tiktokerId?: number;

  @IsOptional()
  @TransformToArrayOfNumbers()
  @IsArray()
  @IsInt({ each: true })
  @Min(ValidateConst.OBJECT_ID.min, { each: true })
  @ApiProperty({ required: false, isArray: true })
    staffIds?: number[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
    ethnicity?: string;

  @ApiProperty({ required: false, example: 'Bác sĩ' })
  @IsOptional()
  @IsString()
    occupation?: string;

  @ApiProperty({ required: false, example: '214123424124' })
  @IsOptional()
  @IsString()
    healthId?: string;

  @ApiProperty({ enum: NotificationType, isArray: true })
  @IsOptional()
  @IsEnum(NotificationType, { each: true })
  @IsArray()
    notificationPreferences?: NotificationType[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @Min(ValidateConst.OBJECT_ID.min)
    oldId?: number;

  @ApiProperty()
  @IsOptional()
  @IsString()
    guardianName?: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
    guardianPhone?: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
    guardianAddress?: string;
}

export type CreateCustomerParams = {
  id?: number;
  name: string;
  phone: string;
  groupId: number;
  avatarUrl?: string;
  email?: string;
  studentDueDate?: Date;
  identificationNumber?: string;
  sex?: string;
  birth?: Date;
  province?: string;
  district?: string;
  ward?: string;
  address?: string;
  appPassword?: string;
  isActive?: boolean;
  images?: string[];
  referrerCustomerId?: number;
  contactChannelId?: number;
  companySourceId?: number;
  tiktokerId?: number;
  ethnicity?: string;
  occupation?: string;
  healthId?: string;
  staffIds?: number[];
  notificationPreferences?: NotificationType[];
  creatorId?: number;
  creatorName?: string;
  creatorTitleId?: number;
  oldId?: number;
  createdAt?: Date;
  guardianName?: string;
  guardianPhone?: string;
  guardianAddress?: string;
};

export class CreateCustomerWithCreatorInfoDto extends IntersectionType(CreateCustomerDto, CreatorInfoDto) {
  @ApiProperty({ required: false })
  @IsOptional()
  @Transform(({ value }) => (value ? parseToISODate(value) : null))
    createdAt?: Date;
}
