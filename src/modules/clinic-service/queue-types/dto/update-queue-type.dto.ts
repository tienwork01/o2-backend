import { PartialType } from '@nestjs/swagger';
import { CreateQueueTypeDto, CreateQueueTypeParams } from './create-queue-type.dto';

export class UpdateQueueTypeDto extends PartialType(CreateQueueTypeDto) { }

export type UpdateQueueTypeParams = Partial<CreateQueueTypeParams>;
