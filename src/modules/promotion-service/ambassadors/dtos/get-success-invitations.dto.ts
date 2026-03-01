import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class GetSuccessfulInvitationsDto {
  @ApiProperty({ example: '0123456789' })
  @IsNotEmpty()
  @IsString()
    phone: string;
}
