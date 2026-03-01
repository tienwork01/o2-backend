import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors } from '@n-constants';
import { OrderRepository } from '../orders.repository';

@Injectable()
export class GetOrderByIdService {
  constructor(
    private readonly orderRepository: OrderRepository,
  ) {}

  async getOrderById(platformId: number, id: number) {
    const result = await this.orderRepository.findById(platformId, id, true, true, true, true, true, true, true);

    if (typeof result === 'undefined') {
      throw new BaseException(Errors.ORDER.ORDER_NOT_FOUND);
    }

    return result;
  }
}
