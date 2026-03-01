import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMinSize, IsArray, IsInt,
} from 'class-validator';

export class ApproveInvoicesDto {
  @IsArray()
  @ArrayMinSize(1)
  @ApiProperty({
    type: [Number],
    description: 'Mảng các id hóa đơn cần xác nhận',
  })
  @IsInt({ each: true })
    ids: number[];
}
