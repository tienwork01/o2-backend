import { PartialType } from '@nestjs/swagger';
import { CreateCateDto, CreateCateParams } from './create-category.dto';

export class UpdateCateDto extends PartialType(CreateCateDto) { }

export type UpdateCateParams = Partial<CreateCateParams>;
