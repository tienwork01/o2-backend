import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { PurchasingOrderStatus } from '@prisma/client';
import { OrderService } from './orders/order.service';

@Controller()
export class PurchasingServiceGrpcController {
  constructor(
    private readonly orderService: OrderService,
  ) {}

  @GrpcMethod('PurchasingServices', 'updatePurchasingOrderStatus')
  async updateOrderStatus(data: { platformId: number, code: string, status: PurchasingOrderStatus }) {
    const { platformId, code, status } = data;

    const result = await this.orderService.updateOrderStatus(platformId, code, status);
    return {
      order: result,
    };
  }

  @GrpcMethod('PurchasingServices', 'getPurchasingOrderByCode')
  async getPurchasingOrderByCode(data: { platformId: number, code: string }) {
    const { platformId, code } = data;

    const result = await this.orderService.getOrderByCodeGrpc(platformId, code);
    return {
      order: result,
    };
  }
}
