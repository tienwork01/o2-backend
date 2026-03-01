import { Inject, Injectable, OnModuleInit } from '@nestjs/common';

import { Errors, ProductTypeNames } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';

import { FindCustomerByIdRequest, FindCustomerByIdResponse } from '@n-protos/gen/src/protos/customer-services_pb';
import { UpdateVoucherStatusRequest } from '@n-protos/gen/src/protos/promotion-services_pb';
import { generateCode } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { ClientGrpc } from '@nestjs/microservices';
import { OrderType, Prisma, PromotionType } from '@prisma/client';
import { firstValueFrom } from 'rxjs';
import {
  CreateOrderWithPromotionsAndBarcodesDto,
  CreateOrderWithPromotionsDto,
} from '../dtos';
import { OrderRepository } from '../orders.repository';
import { CreateOrderService } from './create-order.service';
import { UpdateOrderPaymentService } from './update-order-payment.service';
import { ValidatePromotionService } from './validator';

@Injectable()
export class CreateOrderWithPromotionsService extends CreateOrderService implements OnModuleInit {
  protected promotionClient;

  constructor(
    private readonly validatePromotionService: ValidatePromotionService,
    @Inject(OrderRepository)
    protected readonly orderRepository: OrderRepository,
    @Inject(TransactionHost)
    protected readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    @Inject(UpdateOrderPaymentService)
    protected readonly updateOrderPaymentService: UpdateOrderPaymentService,
    protected readonly createOrderService: CreateOrderService,
    @Inject('CUSTOMER_GRPC_SERVICE') protected readonly customerGrpc: ClientGrpc,
    @Inject('WAREHOUSE_GRPC_SERVICE') protected readonly warehouseGrpc: ClientGrpc,
    @Inject('CLINIC_GRPC_SERVICE') protected readonly clinicGrpc: ClientGrpc,
    @Inject('PRODUCT_GRPC_SERVICE') protected readonly productGrpc: ClientGrpc,
    @Inject('PROMOTION_GRPC_SERVICE') protected readonly promotionGrpc: ClientGrpc,
  ) {
    super(orderRepository, txHost, updateOrderPaymentService, customerGrpc, warehouseGrpc, clinicGrpc, productGrpc);
    this.promotionClient = this.promotionGrpc.getService('PromotionServices');
  }

  onModuleInit() {
    super.onModuleInit();
  }

  async createOrderWithPromotionBarcodes(creatorUser: GetUserDto, data: CreateOrderWithPromotionsAndBarcodesDto) {
    const {
      id: creatorId, name: creatorName, platformId,
    } = creatorUser;

    const isOrderWithPromotion = true;

    let previousLoyaltyPoint = 0;

    const {
      orderItems,
      orderType,
      referenceCode,
      warehouseId,
      stockZoneId,
      promotionIds,
      voucherIds,
      voucherAmount,
      ...rest
    } = data;

    if (rest.customerId) {
      const findCustomerByIdBody = new FindCustomerByIdRequest(
        {
          platformId,
          customerId: data.customerId,
        },
      );

      const findCustomerById = this.customerClient.findCustomerById(findCustomerByIdBody);

      const customer = new FindCustomerByIdResponse(
        await firstValueFrom(findCustomerById),
      );

      if (!customer) {
        throw new BaseException(Errors.ORDER.CUSTOMER_NOT_FOUND);
      } else {
        rest.customerName = customer.name;
        rest.customerPhone = customer.phone;
        previousLoyaltyPoint = customer.loyaltyPoint;
      }
    }

    const orderCode = generateCode(orderType);

    let listOrderItems = orderItems.map((item) => ({
      ...item,
      platformId,
      priceAfterDiscount: Math.max(0, item.sellingPrice - (((item?.discountRate ?? 0) / 100) * (item.sellingPrice ?? 0) + (item?.discountAmount ?? 0) + (item?.voucherAmount ?? 0))),
      itemBarcodes: item.itemBarcodes.map((barcode) => ({
        ...barcode,
        platformId,
        itemLineId: barcode.itemLineId,
      })),
    }));

    const orderItemsWithBarcodes = listOrderItems?.filter((item) => item.itemBarcodes.length > 0);

    // #todo: Validate branch, warehouse
    // #todo: Validate Product, Customer

    if (orderType === OrderType.SO && referenceCode) {
      listOrderItems = await this.populateComboServiceComponentsFromPrescription(platformId, listOrderItems, referenceCode);
    }

    await this.validateOrderItemsQuantity(listOrderItems.map((item) => item.quantity));

    const {
      orderItemsWithPhysicalProducts,
    } = await this.groupOrderItemsByProductType(orderItems);

    let itemPromotions = [];
    let orderPromotion = [];

    if (orderType === OrderType.SO) {
      await this.validatePromotionService.validateTotalAmountWithPromotions({
        totalAmount: rest.totalAmount,
        voucherAmount: voucherAmount ?? 0,
        items: listOrderItems.map((item) => ({
          sellingPrice: item.sellingPrice,
          discountRate: item.discountRate,
          discountAmount: item.discountAmount,
          voucherAmount: item?.voucherAmount,
          quantity: item.quantity,
        })),
      });

      if (orderItemsWithPhysicalProducts.length > 0) {
        await this.validateOrderItemQuantitiesInWarehouse(
          platformId,
          warehouseId,
          orderItemsWithPhysicalProducts.map((item) => ({
            productId: item.productId,
            requestedQuantity: item.quantity,
          })),
        );
      }
      // await this.validateQuantitiesInOrderBarcodesWithQuantitiesInOrderItems(listOrderItems.map(
      //   (item) => ({
      //     quantityInItem: item.quantity,
      //     barcodes: item.itemBarcodes.map((barcode) => ({
      //       quantityInBarcode: barcode.quantity,
      //     })),
      //   }),
      // ), 'equal');

      await this.validateBarcodesInBarcodeStocks(platformId, warehouseId, stockZoneId, listOrderItems);

      if (referenceCode) {
        await this.validatePrescriptionCode(platformId, referenceCode);
      }

      if (promotionIds?.length > 0 || voucherIds) {
        // Validate promotionIds
        const { orderPromotion: orderPromotionsResult, itemPromotions: itemPromotionsResult } = await this.validatePromotionService.validatePromotion(
          platformId,
          rest.customerId,
          rest.branchId,
          voucherAmount,
          listOrderItems.map((item) => ({
            itemLineId: item.itemLineId,
            productId: item.productId,
            quantity: item.quantity,
            sellingPrice: item.sellingPrice,
            voucherAmount: item.voucherAmount,
          })),
          promotionIds,
          voucherIds,
        );

        // Giới hạn promotion amount dựa trên giá trị còn lại của sản phẩm
        itemPromotions = itemPromotionsResult?.map((itemPromotion) => {
          const item = listOrderItems.find((i) => i.itemLineId === itemPromotion.itemLineId);
          if (!item) return itemPromotion;

          // Tính giá trị còn lại sau khi trừ discountRate và discountAmount (chưa trừ voucherAmount)
          const remainingValue = Math.max(0, item.sellingPrice - (((item?.discountRate ?? 0) / 100) * (item.sellingPrice ?? 0) + (item?.discountAmount ?? 0)));

          // Tính tổng promotion amount hiện tại
          const totalPromotionAmount = itemPromotion.promotion.reduce((sum, p) => sum + p.amount, 0);

          // Nếu tổng promotion amount vượt quá giá trị còn lại, điều chỉnh lại
          if (totalPromotionAmount > remainingValue) {
            const ratio = remainingValue / totalPromotionAmount;
            return {
              ...itemPromotion,
              promotion: itemPromotion.promotion.map((p) => ({
                ...p,
                amount: p.amount * ratio,
              })),
            };
          }

          return itemPromotion;
        }) ?? [];

        orderPromotion = orderPromotionsResult ?? [];
      }
    } else if (orderType === OrderType.SOR) {
      await this.validateRefundAmount({
        totalAmount: rest.totalAmount,
        items: listOrderItems.map((item) => ({
          refundAmount: item.refundAmount,
        })),
      });

      await this.validateReferenceCode(platformId, referenceCode);

      // #todo: Validate soldQuantity in SOR with quantity in SO

      await this.validateReturnedQuantitiesInSOWhenCreateSOR(platformId, referenceCode, listOrderItems);

      if (orderItemsWithBarcodes.length > 0) {
        await this.validateQuantitiesInOrderBarcodesWithQuantitiesInOrderItems(orderItemsWithBarcodes.map(
          (item) => ({
            quantityInItem: item.quantity,
            barcodes: item.itemBarcodes.map((barcode) => ({
              quantityInBarcode: barcode.quantity,
            })),
          }),
        ), 'lessOrEqual');

        await this.validateBarcodesExistInBarcodeStocks(platformId, warehouseId, stockZoneId, orderItemsWithBarcodes);
      }
    }

    const loyaltyPoint = await this.updateOrderPaymentService.getCalculatedLoyaltyPoints(platformId, listOrderItems, rest.customerTierId);
    const visitId = await this.getLastVisitByCustomerId(platformId, rest.customerId);

    const result = await this.txHost.withTransaction(async () => {
      const createOrder = await this.orderRepository.createOrder(
        {
          platformId,
          orderType,
          code: orderCode,
          referenceCode,
          warehouseId,
          stockZoneId,
          visitId,
          ...rest,
          previousLoyaltyPoint,
          loyaltyPoint,
          creatorId,
          creatorName,
          isOrderWithPromotion,
          voucherAmount,
          canIncludePromotion: true,
        },
      );

      await this.orderRepository.createOrderItems(
        listOrderItems.map((item) => ({
          ...item,
          itemBarcodes: undefined,
          orderId: createOrder.id,
          voucherInfo: itemPromotions.find((promotion) => promotion.itemLineId === item.itemLineId)?.promotion,
          components: orderType === OrderType.SO ? item.components as unknown as Prisma.InputJsonObject : Prisma.JsonNull,
        })),
      );

      const createOrderItems = await this.orderRepository.findOrderItemsByOrderId(platformId, createOrder.id);

      // Only create barcodes for physical products
      let listOrderBarcodes = listOrderItems.filter((item) => item.productTypeName === ProductTypeNames.PRODUCT || item.productTypeName === ProductTypeNames.COMBO_PRODUCT);

      if (listOrderBarcodes.length > 0) {
        const createOrderBarcodes = listOrderBarcodes.map((item) => item.itemBarcodes.map(
          (barcode) => ({
            itemId: createOrderItems.find((orderItem) => orderItem.itemLineId === item.itemLineId).id,
            ...barcode,
          }),
        )).flat();

        await this.orderRepository.createOrderBarcodes(createOrderBarcodes);
      }

      if (orderType === OrderType.SO) {
        // Create Order Promotionx
        if (itemPromotions?.length > 0) {
          // Group promotions by promotionId and sum amounts
          const promotionMap = new Map();

          itemPromotions.forEach((itemPromotion) => {
            itemPromotion.promotion.forEach((promotion) => {
              const key = promotion.id;
              if (promotionMap.has(key)) {
                promotionMap.get(key).amount += promotion.amount * itemPromotion.quantity;
              } else {
                promotionMap.set(key, {
                  id: promotion.id,
                  type: promotion.type,
                  amount: promotion.amount * itemPromotion.quantity,
                });
              }
            });
          });

          await this.orderRepository.createOrderPromotions(Array.from(promotionMap.values()).map((promotion) => ({
            platformId,
            orderId: createOrder.id,
            promotionId: promotion.id,
            promotionType: promotion.type,
            amount: promotion.amount,
          })));
        }

        if (orderPromotion?.length > 0) {
          await this.orderRepository.createOrderPromotions(orderPromotion.map((promotion) => ({
            platformId,
            orderId: createOrder.id,
            promotionId: promotion.id,
            promotionType: promotion.type as PromotionType,
            amount: promotion.voucher.actualDiscount,
            voucherId: promotion.voucher.voucherId,
            voucherCode: promotion.voucher.voucherCode,
          })));

          // inactivate vouchers converted from loyalty points
          const convertedFromLoyaltyPointsVoucherIds = orderPromotion.filter((promotion) => promotion.type === PromotionType.CONVERTED_FROM_LOYALTY_POINTS)
            .map((promotion) => promotion.voucher.voucherId);
          if (convertedFromLoyaltyPointsVoucherIds.length > 0) {
            await this.updateVoucherStatus(platformId, convertedFromLoyaltyPointsVoucherIds, false);
          }
        }
      } else if (orderType === OrderType.SOR) {
        await this.updateReturnedQuantityInOrderItemsInSOWhenCreateSOR(platformId, referenceCode, listOrderItems);
        if (listOrderBarcodes.length > 0) {
          await this.updateReturnQuantityInOrderBarcodesInSORWhenCreateSOR(platformId, referenceCode, orderItemsWithBarcodes);
        }
      }

      return {
        order: createOrder,
        orderItems: createOrderItems,
        orderBarcodes: listOrderBarcodes,
      };
    });

    return result;
  }

  async createOrderWithPromotion(creatorUser: GetUserDto, data: CreateOrderWithPromotionsDto) {
    const {
      id: creatorId, name: creatorName, platformId,
    } = creatorUser;

    const isOrderWithPromotion = true;

    const {
      orderItems,
      orderType,
      referenceCode,
      promotionIds,
      voucherAmount,
      voucherIds,
      ...rest
    } = data;

    let previousLoyaltyPoint = 0;

    if (rest.customerId) {
      const findCustomerByIdBody = new FindCustomerByIdRequest(
        {
          platformId,
          customerId: data.customerId,
        },
      );

      const findCustomerById = this.customerClient.findCustomerById(findCustomerByIdBody);

      const customer = new FindCustomerByIdResponse(
        await firstValueFrom(findCustomerById),
      );

      if (!customer) {
        throw new BaseException(Errors.ORDER.CUSTOMER_NOT_FOUND);
      } else {
        rest.customerName = customer.name;
        rest.customerPhone = customer.phone;
        previousLoyaltyPoint = customer.loyaltyPoint;
      }
    }

    const orderCode = generateCode(orderType);
    let listOrderItems = orderItems.map((item) => ({
      ...item,
      priceAfterDiscount: Math.max(0, item.sellingPrice - (((item?.discountRate ?? 0) / 100) * (item.sellingPrice ?? 0) + (item?.discountAmount ?? 0) + (item?.voucherAmount ?? 0))),
      platformId,
    }));

    if (orderType === OrderType.SO && referenceCode) {
      listOrderItems = await this.populateComboServiceComponentsFromPrescription(platformId, listOrderItems, referenceCode);
    }

    // #todo: Validate branch, warehouse
    // #todo: Validate Product, Customer
    await this.validateOrderItemsQuantity(listOrderItems.map((item) => item.quantity));

    const {
      orderItemsWithPhysicalProducts,
    } = await this.groupOrderItemsByProductType(orderItems);

    let itemPromotions = [];
    let orderPromotion = [];

    if (orderType === OrderType.SO) {
      await this.validatePromotionService.validateTotalAmountWithPromotions({
        totalAmount: rest.totalAmount,
        voucherAmount: voucherAmount ?? 0,
        items: listOrderItems.map((item) => ({
          sellingPrice: item.sellingPrice,
          discountRate: item.discountRate,
          discountAmount: item.discountAmount,
          voucherAmount: item?.voucherAmount,
          quantity: item.quantity,
        })),
      });

      if (orderItemsWithPhysicalProducts.length > 0) {
        await this.validateOrderItemQuantitiesInWarehouse(platformId, rest.warehouseId, orderItemsWithPhysicalProducts.map((item) => ({
          productId: item.productId,
          requestedQuantity: item.quantity,
        })));
      }

      if (referenceCode) {
        await this.validatePrescriptionCode(platformId, referenceCode);
      }

      if (promotionIds?.length > 0 || voucherIds) {
        const { orderPromotion: orderPromotionsResult, itemPromotions: itemPromotionsResult } = await this.validatePromotionService.validatePromotion(
          platformId,
          rest.customerId,
          rest.branchId,
          voucherAmount,
          listOrderItems.map((item) => ({
            itemLineId: item.itemLineId,
            productId: item.productId,
            quantity: item.quantity,
            sellingPrice: item.sellingPrice,
            voucherAmount: item.voucherAmount,
          })),
          promotionIds,
          voucherIds,
        );

        // Giới hạn promotion amount dựa trên giá trị còn lại của sản phẩm
        itemPromotions = itemPromotionsResult?.map((itemPromotion) => {
          const item = listOrderItems.find((i) => i.itemLineId === itemPromotion.itemLineId);
          if (!item) return itemPromotion;

          // Tính giá trị còn lại sau khi trừ discountRate và discountAmount (chưa trừ voucherAmount)
          const remainingValue = Math.max(0, item.sellingPrice - (((item?.discountRate ?? 0) / 100) * (item.sellingPrice ?? 0) + (item?.discountAmount ?? 0)));

          // Tính tổng promotion amount hiện tại
          const totalPromotionAmount = itemPromotion.promotion.reduce((sum, p) => sum + p.amount, 0);

          // Nếu tổng promotion amount vượt quá giá trị còn lại, điều chỉnh lại
          if (totalPromotionAmount > remainingValue) {
            const ratio = remainingValue / totalPromotionAmount;
            return {
              ...itemPromotion,
              promotion: itemPromotion.promotion.map((p) => ({
                ...p,
                amount: p.amount * ratio,
              })),
            };
          }

          return itemPromotion;
        }) ?? [];

        orderPromotion = orderPromotionsResult ?? [];
      }
    } else if (orderType === OrderType.SOR) {
      await this.validateRefundAmount({
        totalAmount: rest.totalAmount,
        items: listOrderItems.map((item) => ({
          refundAmount: item.refundAmount,
        })),
      });

      await this.validateReferenceCode(platformId, referenceCode);

      // #todo: Validate soldQuantity in SOR with quantity in SO

      await this.validateReturnedQuantitiesInSOWhenCreateSOR(platformId, referenceCode, listOrderItems);
    }

    const loyaltyPoint = await this.updateOrderPaymentService.getCalculatedLoyaltyPoints(platformId, listOrderItems, rest.customerTierId);
    const visitId = await this.getLastVisitByCustomerId(platformId, rest.customerId);

    return this.txHost.withTransaction(async () => {
      const createOrder = await this.orderRepository.createOrder(
        {
          platformId,
          orderType,
          code: orderCode,
          referenceCode,
          visitId,
          ...rest,
          loyaltyPoint,
          previousLoyaltyPoint,
          creatorId,
          creatorName,
          isOrderWithPromotion,
          voucherAmount,
          canIncludePromotion: true,
        },
      );

      await this.orderRepository.createOrderItems(
        listOrderItems.map((item) => ({
          ...item,
          orderId: createOrder.id,
          voucherInfo: itemPromotions.find((promotion) => promotion.itemLineId === item.itemLineId)?.promotion,
          components: orderType === OrderType.SO ? item.components as unknown as Prisma.InputJsonObject : Prisma.JsonNull,
        })),
      );

      // Create Order Promotion
      if (orderType === OrderType.SO) {
        // Create Order Promotion
        if (itemPromotions?.length > 0) {
          // Group promotions by promotionId and sum amounts
          const promotionMap = new Map();

          itemPromotions.forEach((itemPromotion) => {
            itemPromotion.promotion.forEach((promotion) => {
              const key = promotion.id;
              if (promotionMap.has(key)) {
                promotionMap.get(key).amount += promotion.amount * itemPromotion.quantity;
              } else {
                promotionMap.set(key, {
                  id: promotion.id,
                  type: promotion.type,
                  amount: promotion.amount * itemPromotion.quantity,
                });
              }
            });
          });

          await this.orderRepository.createOrderPromotions(Array.from(promotionMap.values()).map((promotion) => ({
            platformId,
            orderId: createOrder.id,
            promotionId: promotion.id,
            promotionType: promotion.type,
            amount: promotion.amount,
          })));
        }

        if (orderPromotion?.length > 0) {
          await this.orderRepository.createOrderPromotions(orderPromotion.map((promotion) => ({
            platformId,
            orderId: createOrder.id,
            promotionId: promotion.id,
            promotionType: promotion.type as PromotionType,
            amount: promotion.voucher.actualDiscount,
            voucherId: promotion.voucher.voucherId,
            voucherCode: promotion.voucher.voucherCode,
          })));

          // inactivate vouchers converted from loyalty points
          const convertedFromLoyaltyPointsVoucherIds = orderPromotion.filter((promotion) => promotion.type === PromotionType.CONVERTED_FROM_LOYALTY_POINTS)
            .map((promotion) => promotion.voucher.voucherId);
          if (convertedFromLoyaltyPointsVoucherIds.length > 0) {
            await this.updateVoucherStatus(platformId, convertedFromLoyaltyPointsVoucherIds, false);
          }
        }
      } else if (orderType === OrderType.SOR) {
        await this.updateReturnedQuantityInOrderItemsInSOWhenCreateSOR(platformId, referenceCode, listOrderItems);
      }
      return createOrder;
    });
  }

  async updateVoucherStatus(platformId: number, voucherIds: number[], status: boolean) {
    const updateVoucherStatusRequest = new UpdateVoucherStatusRequest({
      platformId,
      voucherIds,
      status,
    });

    await firstValueFrom(this.promotionClient.updateVoucherStatus(updateVoucherStatusRequest));
  }
}
