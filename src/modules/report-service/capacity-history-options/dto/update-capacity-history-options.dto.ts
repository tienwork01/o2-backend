import {
    IsArray,
    IsInt,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { TransformToArrayOfNumbers } from '@n-decorators';

export class UpdateCapacityHistoryOptionsDto {
    @TransformToArrayOfNumbers()
    @IsArray()
    @IsInt({ each: true })
    @ApiProperty({
        required: false,
        example: ['1', '2'],
    })
      timeFrameDays?: number[];
}
