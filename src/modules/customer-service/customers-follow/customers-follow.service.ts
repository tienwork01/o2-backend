import { Errors } from '@n-constants';
import { GetUserDto } from '@n-dtos/get-user.dto';
import { BaseException } from '@n-exceptions';
import { makePaginationResponse, maskString } from '@n-utils';
import {
  Injectable,
  OnModuleInit,
} from '@nestjs/common';
import { CustomerFollowRepository } from './customers-follow.repository';
import { CheckCustomerFollowDto } from './dto/check-customer-follow.dto';
import { FilterCustomerFollowDto } from './dto/filter-customer-follow.dto';
import { UpdateCustomerFollowNoteDto } from './dto/update-customer-follow-note.dto';

@Injectable()
export class CustomersFollowService implements OnModuleInit {
  constructor(
    private readonly customerFollowRepository: CustomerFollowRepository,
  ) { }

  onModuleInit() {
  }

  async getFollowedCustomers(platformId: number, filter: FilterCustomerFollowDto, staffId: number) {
    let data = await this.customerFollowRepository.getFollowedCustomers(platformId, filter, staffId);
    const total = await this.customerFollowRepository.getFollowedCustomersCount(platformId, filter, staffId);

    data = data.map((item) => ({
      ...item,
      customer: {
        id: item.customerId,
        name: item.customerName,
        phone: maskString('*', 3, item.customerPhone, 3),
        oldId: item.customerOldId,
      },
      upcomingDate: item.upcomingDate,
      upcomingShiftId: item.upcomingShiftId,
      upcomingShiftStart: item.upcomingShiftStart,
      upcomingShiftEnd: item.upcomingShiftEnd,
    }));

    return makePaginationResponse(data, filter.page, filter.pageSize, Number(total.total));
  }

  async getAllFollowedCustomers(platformId: number, staffId: number) {
    return this.customerFollowRepository.getAllFollowedCustomers(platformId, staffId);
  }

  async checkFollowedCustomers(platformId: number, filter: CheckCustomerFollowDto, staffId: number) {
    const data = await this.customerFollowRepository.checkFollowedCustomers(platformId, filter, staffId);

    return filter.customerIds.map((customerId) => ({
      customerId,
      isFollowed: data.some((item) => item.customerId === customerId),
      note: data.find((item) => item.customerId === customerId)?.note,
      createdAt: data.find((item) => item.customerId === customerId)?.createdAt,
    }));
  }

  async followCustomer(platformId: number, customerId: number, staff: GetUserDto) {
    const customerFollow = await this.customerFollowRepository.getFollowedCustomer(platformId, customerId, staff.id);
    if (customerFollow) {
      throw new BaseException(Errors.CUSTOMER.CUSTOMER_FOLLOW_ALREADY_EXIST);
    }

    return this.customerFollowRepository.followCustomer(platformId, customerId, staff);
  }

  async unfollowCustomer(platformId: number, customerId: number, staff: GetUserDto) {
    const customerFollow = await this.customerFollowRepository.getFollowedCustomer(platformId, customerId, staff.id);

    if (!customerFollow) {
      throw new BaseException(Errors.CUSTOMER.CUSTOMER_FOLLOW_NOT_FOUND);
    }

    return this.customerFollowRepository.unfollowCustomer(customerFollow.id);
  }

  async updateCustomerFollowNote(platformId: number, customerId: number, staff: GetUserDto, data: UpdateCustomerFollowNoteDto) {
    const customerFollow = await this.customerFollowRepository.getFollowedCustomer(platformId, customerId, staff.id);

    if (!customerFollow) {
      throw new BaseException(Errors.CUSTOMER.CUSTOMER_FOLLOW_NOT_FOUND);
    }

    return this.customerFollowRepository.updateCustomerFollowNote(customerFollow.id, data);
  }
}
