import { PartialType } from '@nestjs/swagger';
import { CreateComplaintDto, CreateComplaintParams } from './create-complaint.dto';

export class UpdateComplaintDto extends PartialType(CreateComplaintDto) { }

export type UpdateComplaintParams = Omit<Partial<CreateComplaintParams>, 'customerId'>;
