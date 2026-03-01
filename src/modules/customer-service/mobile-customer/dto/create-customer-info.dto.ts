import { RequestOtpToSignUpDto } from './customer-sign-up.dto';

export class CreateCustomerInfoDto extends RequestOtpToSignUpDto {}

export type CreateCustomerInfoParams = CreateCustomerInfoDto & {
  contactChannelId: number;
}