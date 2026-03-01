import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsArray, ArrayMinSize } from 'class-validator';

export class SendInvoicesToMisaDto {
  @IsArray()
  @ArrayMinSize(1)
  @ApiProperty({
    type: [Number],
    description: 'Mảng các id hóa đơn cần gửi đến MISA',
  })
  @IsNumber({}, { each: true })
    ids: number[];
}
