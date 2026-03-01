import {
  forwardRef, Inject, Injectable, OnModuleInit,
} from '@nestjs/common';

import { Errors, ProductTypeNames } from '@n-constants';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import {
  FindLatestVisitByCustomerIdRequest,
  FindLatestVisitByCustomerIdResponse,
  GetPrescriptionByCodeRequest, GetPrescriptionByCodeResponse, GetProductsByOrderIdAndProductIdsRequest, GetProductsByOrderIdAndProductIdsResponse,
  type GetProductsByOrderIdAndProductIdsResponse_Product,
} from '@n-protos/gen/src/protos/clinic-services_pb';
import { FindCustomerByIdRequest, FindCustomerByIdResponse } from '@n-protos/gen/src/protos/customer-services_pb';
import {
  GetListServiceProductByProductIdsRequest,
  GetListServiceProductByProductIdsResponse,
} from '@n-protos/gen/src/protos/product-services_pb';
import {
  CheckAvailableQuantityRequest, CheckAvailableQuantityResponse, ValidateBarcodeStocksRequest, ValidateBarcodeStocksWithQuantitiesRequest,
} from '@n-protos/gen/src/protos/warehouse-services_pb';
import { generateCode } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { ClientGrpc } from '@nestjs/microservices';
import { OrderServiceItem, OrderType, Prisma } from '@prisma/client';
import { firstValueFrom, lastValueFrom } from 'rxjs';
import {
  CreateOrderBarcodeDto,
  CreateOrderDto, CreateOrderItemDto, CreateOrderWithBarcodesDto,
  UpdateOrderPaymentDto,
} from '../dtos';
import { OrderRepository } from '../orders.repository';
// eslint-disable-next-line import/no-cycle
import { UpdateOrderPaymentService } from './update-order-payment.service';

interface IOrderItemService extends CreateOrderItemDto {
  platformId: number;
}

interface IOrderItemWithBarcodesService extends IOrderItemService {
  itemBarcodes: IItemBarcodeService[];
}

interface IItemBarcodeService extends CreateOrderBarcodeDto {
  platformId: number;
  barcodeId: number;
  quantity: number;
}

@Injectable()
export class CreateOrderService implements OnModuleInit {
  protected warehouseGrpcClient;

  protected clinicGrpcClient;

  protected customerClient;

  protected productClient;

  constructor(
    protected readonly orderRepository: OrderRepository,
    protected readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    @Inject(forwardRef(() => UpdateOrderPaymentService)) protected readonly updateOrderPaymentService: UpdateOrderPaymentService,
    @Inject('CUSTOMER_GRPC_SERVICE') protected readonly customerGrpc: ClientGrpc,
    @Inject('WAREHOUSE_GRPC_SERVICE') protected readonly warehouseGrpc: ClientGrpc,
    @Inject('CLINIC_GRPC_SERVICE') protected readonly clinicGrpc: ClientGrpc,
    @Inject('PRODUCT_GRPC_SERVICE') protected readonly productGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.warehouseGrpcClient = this.warehouseGrpc.getService('WarehouseServices');
    this.clinicGrpcClient = this.clinicGrpc.getService('ClinicServices');
    this.customerClient = this.customerGrpc.getService('CustomerServices');
    this.productClient = this.productGrpc.getService('ProductServices');
  }

  async createOrderWithBarcodes(creatorUser: GetUserDto, data: CreateOrderWithBarcodesDto) {
    const {
      id: creatorId, name: creatorName, platformId,
    } = creatorUser;

    const {
      orderItems,
      orderType,
      referenceCode,
      warehouseId,
      stockZoneId,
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
      platformId,
      priceAfterDiscount: Math.max(0, item.sellingPrice - ((item.discountRate / 100) * item.sellingPrice + item.discountAmount)),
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

    if (orderType === OrderType.SO) {
      await this.validateTotalAmount({
        totalAmount: rest.totalAmount,
        items: listOrderItems.map((item) => ({
          sellingPrice: item.sellingPrice,
          discountRate: item.discountRate,
          discountAmount: item.discountAmount,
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
        },
      );

      await this.orderRepository.createOrderItems(
        listOrderItems.map((item) => ({
          ...item,
          itemBarcodes: undefined,
          orderId: createOrder.id,
          components: orderType === OrderType.SO ? item.components as unknown as Prisma.InputJsonObject : Prisma.JsonNull,
        })),
      );

      const createOrderItems = await this.orderRepository.findOrderItemsByOrderId(platformId, createOrder.id);

      // Only create barcodes for physical products
      const listOrderBarcodes = listOrderItems.filter((item) => item.productTypeName === ProductTypeNames.PRODUCT || item.productTypeName === ProductTypeNames.COMBO_PRODUCT);

      if (listOrderBarcodes.length > 0) {
        const createOrderBarcodes = listOrderBarcodes.map((item) => item.itemBarcodes.map(
          (barcode) => ({
            itemId: createOrderItems.find((orderItem) => orderItem.itemLineId === item.itemLineId).id,
            ...barcode,
          }),
        )).flat();

        await this.orderRepository.createOrderBarcodes(createOrderBarcodes);
      }

      if (orderType === OrderType.SOR) {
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

  async createOrder(creatorUser: GetUserDto, data: CreateOrderDto) {
    const {
      id: creatorId, name: creatorName, platformId,
    } = creatorUser;

    const {
      orderItems,
      orderType,
      referenceCode,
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
      priceAfterDiscount: Math.max(0, item.sellingPrice - ((item.discountRate / 100) * item.sellingPrice + item.discountAmount)),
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

    if (orderType === OrderType.SO) {
      await this.validateTotalAmount({
        totalAmount: rest.totalAmount,
        items: listOrderItems.map((item) => ({
          sellingPrice: item.sellingPrice,
          discountRate: item.discountRate,
          discountAmount: item.discountAmount,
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
          previousLoyaltyPoint,
          loyaltyPoint,
          creatorId,
          creatorName,
        },
      );

      await this.orderRepository.createOrderItems(
        listOrderItems.map((item) => ({
          ...item,
          orderId: createOrder.id,
          components: orderType === OrderType.SO ? item.components as unknown as Prisma.InputJsonObject : Prisma.JsonNull,
        })),
      );

      if (orderType === OrderType.SOR) {
        await this.updateReturnedQuantityInOrderItemsInSOWhenCreateSOR(platformId, referenceCode, listOrderItems);
      }
      return createOrder;
    });
  }

  protected async validateOrderItemsQuantity(quantities: number[]) {
    if (quantities.length === 0) {
      throw new BaseException(Errors.ORDER.QUANTITY_REQUIRED);
    }
  }

  protected async validateTotalAmount(data: {
    totalAmount: number,
    items: {
      sellingPrice: number,
      discountRate: number,
      discountAmount: number,
      quantity: number,
    }[]
  }) {
    const { items, totalAmount } = data;
    const calculatedTotalAmount = items.reduce((acc, item) => {
      let amount = item.sellingPrice;
      if (item.discountRate !== 0) {
        amount -= ((item.sellingPrice * item.discountRate) / 100);
      } else if (item.discountAmount !== 0) {
        amount -= item.discountAmount;
      }
      return acc + (amount * item.quantity);
    }, 0);

    if (totalAmount !== calculatedTotalAmount) {
      throw new BaseException(Errors.ORDER.TOTAL_AMOUNT_NOT_MATCH);
    }
  }

  protected async validateRefundAmount(data: {
    totalAmount: number,
    items: {
      refundAmount: number,
    }[]
  }) {
    const { items, totalAmount } = data;
    const calculatedRefundAmount = items.reduce((acc, item) => acc + item.refundAmount, 0);

    if (totalAmount !== calculatedRefundAmount) {
      throw new BaseException(Errors.ORDER.TOTAL_AMOUNT_NOT_MATCH);
    }
  }

  protected async validatePrescriptionCode(platformId: number, prescriptionCode: string) {
    try {
      const body = new GetPrescriptionByCodeRequest({
        platformId,
        prescriptionCode,
      });

      const request = this.clinicGrpcClient.getPrescriptionByCode(body);

      const result = new GetPrescriptionByCodeResponse(await lastValueFrom(request));

      if (!result.prescription) throw new BaseException(Errors.CLINIC.PRESCRIPTION.PRESCRIPTION_NOT_FOUND);
    } catch (error) {
      throw new BaseException(Errors.ORDER.GET_PRESCRIPTION_THROUGH_GRPC_FAILED);
    }
  }

  protected async validateReferenceCode(platformId: number, referenceCode: string) {
    if (referenceCode) {
      const isValidOrderCode = await this.orderRepository.findByCode(platformId, referenceCode, true, true, true);

      if (!isValidOrderCode) {
        throw new BaseException(Errors.ORDER.ORDER_NOT_FOUND);
      }
    } else {
      throw new BaseException(Errors.ORDER.REFERENCE_CODE_REQUIRED);
    }
  }

  protected async validateOrderItemQuantitiesInWarehouse(platformId: number, warehouseId: number, items: {
    productId: number;
    requestedQuantity: number;
  }[]) {
    const checkAvailableQuantityRequest = new CheckAvailableQuantityRequest({
      platformId,
      warehouseId,
      items,
    });

    const checkAvailableQuantity = this.warehouseGrpcClient.checkAvailableQuantity(checkAvailableQuantityRequest);

    try {
      const result = new CheckAvailableQuantityResponse(await lastValueFrom(checkAvailableQuantity));
      if (!result.isAvailable) {
        throw new BaseException(Errors.WAREHOUSE.STOCK_SHORTAGE);
      }
    } catch {
      throw new BaseException(Errors.WAREHOUSE.STOCK_SHORTAGE);
    }
  }

  protected async validateReturnedQuantitiesInSOWhenCreateSOR(platformId: number, referenceCode: string, orderItems: IOrderItemService[]) {
    const findOrderByCode = await this.orderRepository.findByCode(platformId, referenceCode, true, true, true);

    const { orderServiceItems } = findOrderByCode;

    orderServiceItems.forEach((orderServiceItem) => {
      const findOrderItem = orderItems.find((item) => item.itemLineId === orderServiceItem.itemLineId);

      if (findOrderItem.quantity > orderServiceItem.quantity - orderServiceItem.returnedQuantity) {
        throw new BaseException(Errors.ORDER.ORDER_ITEM_RETURNED_QUANTITY_INVALID);
      }
    });
  }

  protected async updateReturnedQuantityInOrderItemsInSOWhenCreateSOR(platformId: number, referenceCode: string, orderItems: IOrderItemService[]) {
    const findOrderByCode = await this.orderRepository.findByCode(platformId, referenceCode, true, true, true);

    await this.orderRepository.updateReturnedQuantityInOrderItems(
      platformId,
      orderItems.map((item) => ({
        platformId,
        orderId: findOrderByCode.id,
        itemLineId: item.itemLineId,
        returnedQuantity: item.quantity,
      })),
      'increment',
    );
  }

  protected async validateQuantitiesInOrderBarcodesWithQuantitiesInOrderItems(orderItems: {
    quantityInItem: number;
    barcodes: {
      quantityInBarcode: number;
    }[];
  }[], operation: 'equal' | 'lessOrEqual') {
    orderItems.forEach((item) => {
      const totalQuantityInItem = item.barcodes.reduce((acc, barcode) => acc + barcode.quantityInBarcode, 0);

      if (operation === 'equal' && totalQuantityInItem !== item.quantityInItem) {
        throw new BaseException(Errors.ORDER.QUANTITY_IN_ITEM_NOT_EQUAL_QUANTITY_IN_BARCODES);
      }

      if (operation === 'lessOrEqual' && totalQuantityInItem < item.quantityInItem) {
        throw new BaseException(Errors.ORDER.QUANTITY_IN_ITEM_LESS_THAN_QUANTITY_IN_BARCODES);
      }
    });
  }

  protected async updateReturnQuantityInOrderBarcodesInSORWhenCreateSOR(platformId: number, referenceCode: string, orderItems: IOrderItemWithBarcodesService[]) {
    const findOrderByCode = await this.orderRepository.findByCode(platformId, referenceCode, true, true, true);

    const findOrderItems = await this.orderRepository.findOrderItemsByOrderId(platformId, findOrderByCode.id);

    const listBarcodes = orderItems.map((item) => item.itemBarcodes.map((barcode) => ({
      platformId,
      itemId: findOrderItems.find((orderItem) => orderItem.itemLineId === item.itemLineId).id,
      itemLineId: findOrderItems.find((orderItem) => orderItem.itemLineId === item.itemLineId).itemLineId,
      barcodeId: barcode.barcodeId,
      quantity: barcode.quantity,
    }))).flat();

    await this.orderRepository.updateReturnQuantityInOrderBarcodes(
      platformId,
      listBarcodes.map((barcode) => ({
        itemId: barcode.itemId,
        itemLineId: barcode.itemLineId,
        barcodeId: barcode.barcodeId,
        returnedQuantity: barcode.quantity,
      })),
      'increment',
    );
  }

  protected async validateBarcodesInBarcodeStocks(platformId: number, warehouseId: number, stockZoneId: number, orderItemWithBarcodes: IOrderItemWithBarcodesService[]) {
    const listBarcodes: { barcodeId: number, quantity: number }[] = orderItemWithBarcodes.reduce((acc, item) => {
      item.itemBarcodes.forEach((barcode) => {
        const found = acc.find((b) => b.barcodeId === barcode.barcodeId);
        if (found) {
          found.quantity += barcode.quantity;
        } else {
          acc.push({
            barcodeId: barcode.barcodeId,
            quantity: barcode.quantity,
          });
        }
      });
      return acc;
    }, []);

    if (listBarcodes.length > 0) {
      const validateBarcodeStocksWithQuantitiesRequest = new ValidateBarcodeStocksWithQuantitiesRequest({
        platformId,
        warehouseId,
        stockZoneId,
        items: listBarcodes,
      });

      try {
        await firstValueFrom(this.warehouseGrpcClient.validateBarcodeStocksWithQuantities(validateBarcodeStocksWithQuantitiesRequest));
      } catch {
        throw new BaseException(Errors.WAREHOUSE.BARCODE_NOT_FOUND);
      }
    }
  }

  protected async validateBarcodesExistInBarcodeStocks(platformId: number, warehouseId: number, stockZoneId: number, orderItemWithBarcodes: IOrderItemWithBarcodesService[]) {
    const listBarcodes: number[] = orderItemWithBarcodes.reduce((acc, item) => {
      item.itemBarcodes.forEach((barcode) => {
        const found = acc.find((b) => b.barcodeId === barcode.barcodeId);
        if (!found) {
          acc.push(
            barcode.quantity,
          );
        }
      });
      return acc;
    }, []);

    const validateBarcodeStocksRequest = new ValidateBarcodeStocksRequest({
      platformId,
      warehouseId,
      stockZoneId,
      barcodeIds: listBarcodes,
    });

    try {
      await firstValueFrom(this.warehouseGrpcClient.validateBarcodeStocks(validateBarcodeStocksRequest));
    } catch {
      throw new BaseException(Errors.WAREHOUSE.BARCODE_NOT_FOUND);
    }
  }

  protected async groupOrderItemsByProductType(orderItems: CreateOrderItemDto[]) {
    const orderItemsWithServiceProducts = [];
    const orderItemsWithServiceProductCombos = [];
    const orderItemsWithPhysicalProducts = [];
    orderItems.forEach((item) => {
      if (item.productTypeName === ProductTypeNames.PRODUCT || item.productTypeName === ProductTypeNames.COMBO_PRODUCT) {
        orderItemsWithPhysicalProducts.push(item);
      } else if (item.productTypeName === ProductTypeNames.SERVICE || item.productTypeName === ProductTypeNames.COMBO_SERVICE) {
        if (item.productTypeName === ProductTypeNames.SERVICE) {
          const existingIndex = orderItemsWithServiceProducts.findIndex((entry) => entry.productId === item.productId);
          if (existingIndex > -1) {
            orderItemsWithServiceProducts[existingIndex].quantity += item.quantity;
          } else {
            orderItemsWithServiceProducts.push(item);
          }
        } else {
          const existingIndex = orderItemsWithServiceProductCombos.findIndex((entry) => entry.productId === item.productId);
          if (existingIndex > -1) {
            orderItemsWithServiceProductCombos[existingIndex].quantity += item.quantity;
          } else {
            orderItemsWithServiceProductCombos.push(item);
          }
        }
      }
    });

    return {
      orderItemsWithServiceProducts,
      orderItemsWithServiceProductCombos,
      orderItemsWithPhysicalProducts,
    };
  }

  protected countCompleteComboProducts(comboOrderItems: OrderServiceItem[], comboProductInput: GetProductsByOrderIdAndProductIdsResponse_Product[]) {
    // Nhóm comboProductInput theo comboId
    const groupedProducts = comboProductInput.reduce((acc, product) => {
      if (!acc[product.comboId]) {
        acc[product.comboId] = [];
      }
      acc[product.comboId].push(product);
      return acc;
    }, {});

    // Đếm số lần mỗi combo còn nguyên
    const comboOccurrences = new Map<number, number>();

    comboOrderItems.forEach((combo) => {
      const comboProducts = groupedProducts[combo.productId];
      if (!comboProducts) {
        comboOccurrences.set(combo.productId, 0);
        return;
      }

      let occurrences = Infinity;

      (combo.components as {
        selectedIndex: number,
        options: {
          productId: number,
          productName: string,
          sku: string,
          quantity: number,
        }[],
      }[])?.forEach((component) => {
        const selectedIndex = component.selectedIndex > -1 ? component.selectedIndex : 0;
        const selectedOption = component.options[selectedIndex];
        const product = comboProducts.find((p) => p.productId === selectedOption.productId);
        if (!product) {
          occurrences = 0;
        } else {
          const possibleOccurrences = Math.floor(product.availableQuantity / selectedOption.quantity);
          occurrences = Math.min(occurrences, possibleOccurrences);
        }
      });

      comboOccurrences.set(combo.productId, occurrences);
    });

    return comboOccurrences;
  }

  async checkAvailableQuantity(creatorUser: GetUserDto, id: number, data: UpdateOrderPaymentDto) {
    const returnedOrder = await this.orderRepository.findSORByIdWithItems(creatorUser.platformId, id);
    const { orderServiceItems: orderItems, referenceCode } = returnedOrder;

    if (orderItems.length === 0) {
      throw new BaseException(Errors.ORDER.ORDER_ITEM_NOT_FOUND);
    }

    // Tìm đơn bán hàng
    const order = await this.orderRepository.findByCode(creatorUser.platformId, referenceCode, true);

    const returnProducts = orderItems.filter((item) => item.quantity > 0);

    // Lọc để lấy danh sách sản phẩm dịch vụ trong đơn trả hàng
    const getListServiceProductRequest = new GetListServiceProductByProductIdsRequest({
      platformId: creatorUser.platformId,
      productIds: returnProducts.map((item) => item.productId),
    });
    const getListServiceProduct = this.productClient.getListServiceProductByProductIds(getListServiceProductRequest);
    const { comboIds, singleIds } = new GetListServiceProductByProductIdsResponse(
      await firstValueFrom(getListServiceProduct),
    );

    // Nếu không có thì hoàn tiền
    if (!comboIds.length && !singleIds.length) {
      return this.updateOrderPaymentService.updateOrderPayment(id, creatorUser, data);
    }

    // Lấy số lượng sản phẩm khả dụng trong ví dịch vụ
    const getProductsByOrderIdAndProductIdsRequest = new GetProductsByOrderIdAndProductIdsRequest({
      platformId: creatorUser.platformId,
      orderId: order.id,
      singleIds,
      comboIds: comboIds.map((combo) => combo.id),
    });
    const getProductsByOrderIdAndProductIds = this.clinicGrpcClient.getProductsByOrderIdAndProductIds(getProductsByOrderIdAndProductIdsRequest);
    const { singleProducts, comboProducts } = new GetProductsByOrderIdAndProductIdsResponse(
      await firstValueFrom(getProductsByOrderIdAndProductIds),
    );

    const availableSignleProducts = new Map<number, number>();
    singleProducts.forEach((product) => {
      availableSignleProducts.set(product.productId, product.availableQuantity);
    });

    const comboOrderItems = order.orderServiceItems.filter((item) => comboIds.some((combo) => combo.id === item.productId));

    const availableComboProducts = this.countCompleteComboProducts(comboOrderItems, comboProducts);
    const availableQuantityMap = new Map<number, number>([...availableSignleProducts, ...availableComboProducts]);

    const returnProductMap = new Map<number, {
      productId: number,
      productName: string,
      availableQuantity: number,
      returnedQuantity: number,
    }>();

    returnProducts.forEach((serviceProduct) => {
      if (serviceProduct.quantity > availableQuantityMap.get(serviceProduct.productId)) {
        returnProductMap.set(serviceProduct.productId, {
          productId: serviceProduct.productId,
          productName: serviceProduct.productName,
          availableQuantity: availableQuantityMap.get(serviceProduct.productId) || 0,
          returnedQuantity: serviceProduct.quantity,
        });
      }
    });

    if (returnProductMap.size === 0) {
      return this.updateOrderPaymentService.updateOrderPayment(id, creatorUser, data);
    }

    return [...returnProductMap.values()];
  }

  async getLastVisitByCustomerId(platformId: number, customerId: number) {
    let visitId = null;

    if (!customerId) {
      return visitId;
    }

    const findLatestVisitByCustomerIdRequest = new FindLatestVisitByCustomerIdRequest({
      platformId,
      customerId,
    });

    const findLatestVisitByCustomerId = this.clinicGrpcClient.findLatestVisitByCustomerId(findLatestVisitByCustomerIdRequest);

    const findLatestVisitByCustomerIdResponse = new FindLatestVisitByCustomerIdResponse(await firstValueFrom(findLatestVisitByCustomerId));

    visitId = findLatestVisitByCustomerIdResponse?.visitId ?? null;

    return visitId;
  }

  async populateComboServiceComponentsFromPrescription<T extends IOrderItemService>(
    platformId: number,
    orderItems: T[],
    referenceCode?: string,
  ) {
    if (!referenceCode) {
      return orderItems;
    }

    const prescriptionItems = await this.getPrescriptionItems(platformId, referenceCode);

    if (!prescriptionItems?.length) {
      return orderItems;
    }

    const componentsByProductId = new Map<number, typeof prescriptionItems[0]['components']>();
    prescriptionItems.forEach((item) => {
      if (item.components?.length) {
        componentsByProductId.set(item.productId, item.components);
      }
    });

    if (componentsByProductId.size === 0) {
      return orderItems;
    }

    return orderItems.map((item) => {
      if (item.productTypeName !== ProductTypeNames.COMBO_SERVICE) {
        return item;
      }

      if (item.components?.length) {
        return item;
      }

      const components = componentsByProductId.get(item.productId);

      if (!components?.length) {
        return item;
      }

      return {
        ...item,
        components,
      } as T;
    });
  }

  private async getPrescriptionItems(platformId: number, prescriptionCode: string) {
    const getPrescriptionByCodeBody = new GetPrescriptionByCodeRequest({
      platformId,
      prescriptionCode,
    });

    const getPrescriptionByCode = this.clinicGrpcClient.getPrescriptionByCode(getPrescriptionByCodeBody);

    const getPrescriptionByCodeResult = new GetPrescriptionByCodeResponse(await lastValueFrom(getPrescriptionByCode));

    return getPrescriptionByCodeResult.prescription?.items ?? [];
  }
}
