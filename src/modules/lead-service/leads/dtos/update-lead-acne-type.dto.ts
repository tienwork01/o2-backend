import { ApiProperty } from '@nestjs/swagger';
import {
    IsArray, IsInt, Min,
} from 'class-validator';
import { ValidateConst } from '@n-constants';

export class UpdateLeadAcneTypeDto {
    @ApiProperty({ example: [1, 2, 3] })
    @IsArray()
    @IsInt({ each: true })
    @Min(ValidateConst.OBJECT_ID.min, { each: true })
    acneTypeIds: number[];
}
