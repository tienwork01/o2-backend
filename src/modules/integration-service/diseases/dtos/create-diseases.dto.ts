import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateDiseasesDto {
  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    chapterCode?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    chapterNameEn?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    chapterNameVi?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    mainGroupCode?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    mainGroupNameEn?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    mainGroupNameVi?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    subGroup1Code?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    subGroup1NameEn?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    subGroup1NameVi?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    subGroup2Code?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    subGroup2NameEn?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    subGroup2NameVi?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    typeCode?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    typeNameEn?: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    typeNameVi?: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: true })
    diseaseCode: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    diseaseCodePlain: string;

  @IsOptional()
  @IsString()
  @ApiProperty({ required: false })
    diseaseNameEn?: string;

  @IsNotEmpty()
  @IsString()
  @ApiProperty({ required: false })
    diseaseNameVi?: string;
}

export type CreateDiseasesParams = {
  chapterCode?: string;
  chapterNameEn?: string;
  chapterNameVi?: string;
  mainGroupCode?: string;
  mainGroupNameEn?: string;
  mainGroupNameVi?: string;
  subGroup1Code?: string;
  subGroup1NameEn?: string;
  subGroup1NameVi?: string;
  subGroup2Code?: string;
  subGroup2NameEn?: string;
  subGroup2NameVi?: string;
  typeCode?: string;
  typeNameEn?: string;
  typeNameVi?: string;
  diseaseCode: string;
  diseaseCodePlain?: string;
  diseaseNameEn?: string;
  diseaseNameVi?: string;
  diagnosis?: string;
};
