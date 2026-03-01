import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString } from 'class-validator';

export namespace Controller {
  export class UpdatePermissionData {
    @ApiProperty()
    @IsString()
    @Transform(({ value }) => value?.trim())
      name?: string;

    @ApiProperty()
    @IsString()
    @Transform(({ value }) => value?.trim())
      description?: string;
  }
}
