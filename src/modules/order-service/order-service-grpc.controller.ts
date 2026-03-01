import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { OrderStatus, ProductGroup, type PromotionType } from '@prisma/client';
import { OrderService } from './orders/services';
import { OrderQueueJobsService } from './queue-jobs/order-queue-jobs.service';

@Controller()
export class OrderServiceGrpcController {
  constructor(
    private readonly orderService: OrderService,
    private readonly orderQueueJobsService: OrderQueueJobsService,
  ) { }

  @GrpcMethod('OrderServices', 'updateOrderStatus')
  async updateOrderStatusGrpc(data: {
    platformId: number;
    orderCode: string;
    status: OrderStatus;
  }) {
    await this.orderService.updateOrderStatus(data.platformId, data.orderCode, data.status);
    return 'Update order status successfully';
  }

  @GrpcMethod('OrderServices', 'getListTotalAmountInOrdersByListPrescriptionCode')
  async getListTotalAmountInOrdersByListPrescriptionCode(data: {
    platformId: number;
    listPrescriptionCode: string[];
  }) {
    const result = await this.orderService.getListTotalAmountByListPrescriptionCode(data.platformId, data.listPrescriptionCode);

    return {
      orderAmounts: result,
    };
  }

  @GrpcMethod('OrderServices', 'getListTotalAmountInOrdersByListVisitId')
  async getListTotalAmountInOrdersByListVisitId(data: {
    platformId: number;
    listVisitId: number[];
  }) {
    const result = await this.orderService.getListTotalAmountByListVisitId(data.platformId, data.listVisitId);

    return {
      orderAmounts: result,
    };
  }

  @GrpcMethod('OrderServices', 'createOrderBarcodes')
  async createOrderBarcodes(data: {
    platformId: number;
    orderCode: string;
    isFirst: boolean;
    barcodes: {
      itemLineId: number,
      barcodeId: number,
      quantity: number
    }[];
  }) {
    const result = await this.orderService.createOrderBarcodes(data.platformId, data.isFirst, data.orderCode, data.barcodes);
    return { count: result.count };
  }

  @GrpcMethod('OrderServices', 'getListOrdersByReferenceCode')
  async getListOrdersByReferenceCode(data: {
    platformId: number;
    referenceCode: string;
  }) {
    const result = await this.orderService.getListOrdersByReferenceCode(data.platformId, data.referenceCode);
    return { orders: result };
  }

  @GrpcMethod('OrderServices', 'getListOrdersByPromotionId')
  async getListOrdersByPromotionId(data: {
    platformId: number;
    promotionId: number;
    promotionType: PromotionType;
    page: number;
    pageSize: number;
  }) {
    const result = await this.orderService.getListOrdersByPromotionId(data.platformId, data.promotionId, {
      promotionType: data.promotionType,
      page: data.page,
      pageSize: data.pageSize,
    });
    return { orders: result.results, total: result.total };
  }

  @GrpcMethod('OrderServices', 'getPurchaseQuantityInProductIdsByCustomerId')
  async getPurchaseQuantityInProductIdsByCustomerId(data: {
    platformId: number;
    customerId: number;
    productIds: number[];
  }) {
    const result = await this.orderService.getPurchaseQuantityInProductIdsByCustomerId(data.platformId, data.customerId, data.productIds);
    return {
      purchaseQuantities: result,
    };
  }

  @GrpcMethod('OrderServices', 'getAmountOfProductSold')
  async getAmountOfProductSold(data: {
    platformId: number;
    from: string;
    to: string;
  }) {
    const result = await this.orderService.getAmountOfProductSold(data.platformId, data.from, data.to);
    return {
      productAmounts: result,
    };
  }

  @GrpcMethod('OrderServices', 'getListOrdersByVisitId')
  async getListOrdersByVisitId(data: {
    platformId: number;
    visitId: number;
  }) {
    const result = await this.orderService.getListOrdersByVisitId(data.platformId, data.visitId);
    return {
      orders: result,
    };
  }

  @GrpcMethod('OrderServices', 'getListOrderItemsByVisitIds')
  async getListOrderItemsByVisitIds(data: {
    platformId: number;
    visitIds: number[];
    search: string;
    page: number;
    pageSize: number;
    group: ProductGroup;
    status: 'USING' | 'FINISHED';
  }) {
    const result = await this.orderService.getListOrderItemsByVisitIds(data.platformId, data.visitIds, data.page, data.pageSize, data.search, data.group, data.status);
    return {
      total: result.total,
      data: result.data,
    };
  }

  @GrpcMethod('OrderServices', 'calculateAccumulatedDoseByVisits')
  async calculateAccumulatedDoseByVisits(data: {
    visitIds: number[];
    productAccumulatedDoses: { productId: number, accumulatedDose: number }[];
  }) {
    const result = await this.orderService.calculateAccumulatedDoseByVisits(data.visitIds, data.productAccumulatedDoses);
    return {
      visitAccumulatedDoses: result,
    };
  }

  @GrpcMethod('OrderServices', 'getQuantityProductOfVisit')
  async getQuantityProductOfVisit(data: {
    platformId: number;
    from: string;
    to: string;
    productIds: number[];
  }) {
    const result = await this.orderService.getQuantityProductOfVisit(data.platformId, data.from, data.to, data.productIds);
    return {
      productVisits: result,
    };
  }

  @GrpcMethod('OrderServices', 'findFirstVisitReachingAccumulatedDose')
  async findFirstVisitReachingAccumulatedDose(data: {
    visitIds: number[];
    productAccumulatedDoses: { productId: number, accumulatedDose: number }[];
    targetTotalAccumulatedDose: number;
  }) {
    return this.orderService.findFirstVisitReachingAccumulatedDose(data.visitIds, data.productAccumulatedDoses, data.targetTotalAccumulatedDose);
  }

  @GrpcMethod('OrderServices', 'calculateAccumulatedDoseByTreatmentDoses')
  async calculateAccumulatedDoseByTreatmentDoses(data: {
    treatmentDoses: {
      treatmentDoseId: number;
      visitIds: number[];
      endDate?: string;
    }[];
    productAccumulatedDoses: { productId: number, accumulatedDose: number }[];
  }) {
    const result = await this.orderService.calculateAccumulatedDoseByTreatmentDoses(data.treatmentDoses, data.productAccumulatedDoses);
    return {
      treatmentDoseAccumulatedDoses: result,
    };
  }

  @GrpcMethod('OrderServices', 'findVisitsByCustomerProduct')
  async findVisitsByCustomerProduct(data: {
    customerId: number;
    productIds: number[];
  }) {
    const result = await this.orderService.findVisitsByCustomerProduct(data.customerId, data.productIds);
    return {
      visitIds: result,
    };
  }

  @GrpcMethod('OrderServices', 'getUniqueCreatedDates')
  async getUniqueCreatedDates(data: {
    customerId: number;
    productIds: number[];
  }) {
    const result = await this.orderService.getUniqueCreatedDates(data.customerId, data.productIds);
    return {
      createdDates: result,
    };
  }

  @GrpcMethod('OrderServices', 'getNetQuantityByCustomerAndProducts')
  async getNetQuantityByCustomerAndProducts(data: {
    customerIds: number[];
    productIds: number[];
  }) {
    const result = await this.orderService.getNetQuantityByCustomerAndProducts(data.customerIds, data.productIds);
    return {
      productNetQuantities: result,
    };
  }

  @GrpcMethod('OrderServices', 'updateAdviceNurse')
  async updateAdviceNurse(data: {
    platformId: number;
    visitId: number;
    adviceNurse: string;
  }) {
    await this.orderService.updateAdviceNurse(data.platformId, data.visitId, data.adviceNurse);
    return {
      message: 'Update advice nurse successfully',
    };
  }

  @GrpcMethod('OrderServices', 'addToOrderQueue')
  async addToOrderQueue(data: {
    platformId: number;
    orderId: number;
    type: string;
    runAt: string;
    payload?: string;
  }) {
    await this.orderQueueJobsService.enqueue(data.platformId, data.type, data.orderId, data.runAt, data.payload);
    return {
      message: 'Add to order queue successfully',
    };
  }

  @GrpcMethod('OrderServices', 'getOrderByCode')
  async getOrderByCode(data: {
    platformId: number;
    code: string;
  }) {
    const result = await this.orderService.getOrderByCode(data.platformId, data.code);
    return {
      id: result.id,
    };
  }
  
  @GrpcMethod('OrderServices', 'updateOrderItemsComponents')
  async updateOrderItemsComponents(data: {
    data: {
      platformId: number;
      id: number;
      components: {
        selectedIndex: number;
        options: {
          productId: number;
          productName: string;
          sku: string;
          quantity: number;
        }[];
      }[];
    }[]
  }) {
    await this.orderService.updateOrderItemsComponents(data.data);
    return 'Update order items components successfully';
  }
  

  @GrpcMethod('OrderServices', 'checkCustomerHasOrdersByStatus')
  async checkCustomerHasOrdersByStatus(data: {
    customerId: number;
    statuses: string[];
  }) {
    const result = await this.orderService.checkCustomerHasOrdersByStatus(data.customerId, data.statuses);
    return {
      isHasOrders: result,
    };
  }

  @GrpcMethod('OrderServices', 'findFirstOrderWithAtLeastOneService')
  async findFirstOrderWithAtLeastOneService(data: {
    platformId: number;
    customerId: number;
  }) {
    const result = await this.orderService.findFirstOrderWithAtLeastOneService(data.platformId, data.customerId);
    return { order: result };
  }

  @GrpcMethod('OrderServices', 'checkIfCustomerHasOrderWithVoucherId')
  async checkIfCustomerHasOrderWithVoucherId(data: {
    platformId: number;
    customerId: number;
    voucherId: number;
  }) {
    const result = await this.orderService.checkIfCustomerHasOrderWithVoucherId(data.platformId, data.customerId, data.voucherId);
    return { order: result };
  }
}
