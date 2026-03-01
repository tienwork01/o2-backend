import { ApiProperty, OmitType, PartialType } from '@nestjs/swagger';
import { ValidateNested, IsOptional } from 'class-validator';
import { UpdateProductConsumableStatusDto, UpdateProductConsumableStatusParams } from '@n-modules/product-service/product-consumables/dto/update-product-consumable.dto';
import { Type } from 'class-transformer';
import { CreateProductDto, CreateProductParams } from './create-product.dto';

export class UpdateProductDto extends PartialType(CreateProductDto) {
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => UpdateProductConsumableStatusDto)
  @ApiProperty({
    type: [UpdateProductConsumableStatusDto],
    required: false,
    description: 'Danh sách consumable items cần cập nhật trạng thái',
  })
    updateConsumables?: UpdateProductConsumableStatusDto[];
}

export type UpdateProductParams = Partial<CreateProductParams> & {
  updateConsumables?: UpdateProductConsumableStatusParams[];
};
