import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsString } from 'class-validator';

export class QueueRuleDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'rule-1762144315594' })
    id: string;

  @IsBoolean()
  @IsNotEmpty()
  @ApiProperty({ example: true })
    hasForm: boolean;

  @IsBoolean()
  @IsNotEmpty()
  @ApiProperty({ example: false })
    withoutForm: boolean;

  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: '2' })
    minutes: string;
}
