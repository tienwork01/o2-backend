import { PickType } from '@nestjs/swagger';
import { CreateCustomerDto } from './create-customer.dto';

export class UpdateStatusCustomerDto extends PickType(CreateCustomerDto, ['isActive'] as const) {}
