import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateProductServiceSettingDto } from './create-product-service-setting.dto';

export class UpdateProductServiceSettingDto extends PartialType(
  OmitType(CreateProductServiceSettingDto, ['productServiceId'] as const),
) {}
