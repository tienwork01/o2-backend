import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty } from 'class-validator';

export class UpdateInvoiceProductDto {
  @IsNotEmpty()
  @IsBoolean()
  @ApiProperty({
    required: true,
    description: 'Trạng thái gửi lên  Meinvoice',
  })
    shouldBeSentToMisa: boolean;
}
