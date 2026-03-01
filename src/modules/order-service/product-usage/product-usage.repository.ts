import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { OrderRepository } from '../orders/orders.repository';

@Injectable()
export class ProductUsageRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly orderRepository: OrderRepository,
  ) {}

  async findAllProducts(platformId: number, customerId: number) {
    const allPaidOrders = await this.orderRepository.findAllPaidOrdersByCustomerId(platformId, customerId);

    if (allPaidOrders.length === 0) {
      return [];
    }

    const allProducts = allPaidOrders.flatMap((order) => order.orderServiceItems.flatMap((orderServiceItem) => ({
      orderId: order.id,
      paymentDate: order.orderServicePayments[0].createdAt,
      ...orderServiceItem,
    }))).filter((product) => product.quantity > 0);

    return allProducts;
  }
}
