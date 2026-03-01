import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { GetUserDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { AMBASSADOR, Errors } from '@n-constants';
import { ClientGrpc } from '@nestjs/microservices';
import {
  FindFirstOrderWithAtLeastOneServiceRequest, FindFirstOrderWithAtLeastOneServiceResponse, GetPurchaseQuantityInProductIdsByCustomerIdRequest, GetPurchaseQuantityInProductIdsByCustomerIdResponse,
} from '@n-protos/gen/src/protos/order-services_pb';
import { firstValueFrom } from 'rxjs';
import {
  ProductGroup, PromotionServicePromotion, PromotionServiceVoucher, PromotionStatus, PromotionType,
} from '@prisma/client';
import {
  ApplyPromotionsForOrderDto, FindPromotionsForOrderDto, OrderItem,
} from './dtos/find-promotions-in-create-order.dto';
import { PromotionService } from './promotion.service';
import {
  EligiblePromotionsForOrder, EligiblePromotionsForOrderWithTotalPromotionDiscountAndOverBudgetStatus, PromotionsForOrderRepository, Voucher,
} from './promotions-for-order.repository';
import { AmbassadorRepository } from '../ambassadors/ambassador.repository';
import { PromotionRepository } from './promotion.repository';

interface PromotionInfo extends Omit<EligiblePromotionsForOrder, 'benefits'> {
  voucher: Voucher & {
    actualDiscount: number;
  }
}

@Injectable()
export class PromotionsForOrderService implements OnModuleInit {
  private orderClient;

  constructor(
    private readonly promotionService: PromotionService,
    private readonly promotionRepository: PromotionRepository,
    private readonly promotionsForOrderRepository: PromotionsForOrderRepository,
    private readonly ambassadorRepository: AmbassadorRepository,
    @Inject('ORDER_GRPC_SERVICE') private readonly orderGrpc: ClientGrpc,
  ) { }

  onModuleInit() {
    this.orderClient = this.orderGrpc.getService('OrderServices');
  }

  private async getListPromotionCustomFilter(creatorUser: GetUserDto, filter: FindPromotionsForOrderDto) {
    const { platformId } = creatorUser;
    const { customerId, branchId, orderItems } = filter;
    const uniqueProductIds = [...new Set(orderItems.map((item) => item.productId))];

    const validCustomer = await this.promotionService.validateCustomerAndReturn(platformId, customerId);
    await this.promotionService.validateBranch(platformId, branchId);
    const validProducts = await this.promotionService.validateProductIdsAndReturn(platformId, uniqueProductIds);

    const purchaseQuantities = await this.getPurchaseQuantityInProductIdsByCustomerId(platformId, customerId, uniqueProductIds);

    const customFilter = {
      branchId,
      customerId,
      customerGroupId: validCustomer?.group?.id,
      customerTierId: validCustomer?.tier?.id,
      orderItems: this.groupOrderItemsByProductId(orderItems).map((item) => {
        const product = validProducts.products.find((p) => p.id === item.productId);
        const purchaseQuantity = purchaseQuantities.find((p) => p.productId === item.productId);

        const result = {
          productId: Number(item.productId),
          productBrandId: product?.brandId !== 0 ? Number(product?.brandId) : 0,
          productCategoryIds: product?.categoryIds ?? [],
          quantity: Number(item.quantity),
          sellingPrice: Number(item.sellingPrice),
          purchaseQuantity: purchaseQuantity?.purchaseQuantity ?? 0,
          productGroup: product?.group as ProductGroup,
        };

        return result;
      }),
      oldVoucherIds: filter.oldVoucherIds,
    };

    return customFilter;
  }

  // ----------------------------Public API Methods----------------------------

  async getListPromotionsForOrder(
    creatorUser: GetUserDto,
    filter: FindPromotionsForOrderDto,
    ambassadorVoucher?: PromotionServiceVoucher & { promotion: PromotionServicePromotion },
  ) {
    const { platformId } = creatorUser;

    const customFilter = await this.getListPromotionCustomFilter(creatorUser, filter);

    const result = await this.promotionsForOrderRepository.findEligiblePromotionsForOrder(platformId, customFilter);

    const resultWithOverBudgetStatus = this.getListPromotionsWithTotalPromotionDiscountAndOverBudgetStatus(result, customFilter.orderItems);

    if (ambassadorVoucher) {
      await this.validateAmbassadorPromotionEligibility(platformId, customFilter.customerId, customFilter.orderItems, ambassadorVoucher, filter.orderId);

      const { promotion, ...rest } = ambassadorVoucher;

      resultWithOverBudgetStatus.push({
        ...promotion,
        type: PromotionType.AMBASSADOR,
        status: PromotionStatus.ACTIVE,
        budget: Number(promotion.budget),
        spentAmount: Number(promotion.spentAmount),
        benefits: {
          ambassador: [
            {
              ...rest,
              voucherId: rest.id,
              voucherCode: rest.code,
              discountRate: Number(rest.discountRate),
            },
          ],
        },
      });
    }

    return resultWithOverBudgetStatus;
  }

  async applyPromotionsForOrder(creatorUser: GetUserDto, filter: ApplyPromotionsForOrderDto) {
    const {
      orderItems, voucherIds,
    } = filter;

    const uniqueProductIds = [...new Set(orderItems.map((item) => item.productId))];

    const eligiblePromotions = await this.validatePromotionsInCreateOrder(creatorUser, filter);

    const purchaseQuantities = await this.getPurchaseQuantityInProductIdsByCustomerId(creatorUser.platformId, filter.customerId, uniqueProductIds);

    const productInfo = await this.promotionService.validateProductIdsAndReturn(creatorUser.platformId, uniqueProductIds);

    const promotionBenefitsForItems = this.calculatePromotionBenefitsForEachItemInOrder(this.groupOrderItemsByProductId(orderItems).map((item) => ({
      ...item,
      purchaseQuantity: purchaseQuantities.find((p) => p.productId === item.productId)?.purchaseQuantity ?? 0,
    })), eligiblePromotions);

    const promotionBenefitsForOrder = this.calculatePromotionBenefitsForOrder(orderItems.map((item) => ({
      ...item,
      group: productInfo.products.find((p) => p.id === item.productId)?.group as ProductGroup,
    })), promotionBenefitsForItems, eligiblePromotions, voucherIds);

    return {
      promotionBenefitsForItems,
      promotionBenefitsForOrder,
    };
  }

  async autofillPromotionsForOrder(creatorUser: GetUserDto, filter: FindPromotionsForOrderDto) {
    const {
      orderItems,
    } = filter;

    const uniqueProductIds = [...new Set(orderItems.map((item) => item.productId))];

    const groupedOrderItems = this.groupOrderItemsByProductId(orderItems);

    const purchaseQuantities = await this.getPurchaseQuantityInProductIdsByCustomerId(creatorUser.platformId, filter.customerId, uniqueProductIds);

    const eligiblePromotions = await this.getListPromotionsForOrder(creatorUser, filter);
    const fitBudgetPromotions = eligiblePromotions.filter((p) => !p.overBudget);
    const matchingPromotions = fitBudgetPromotions;

    const bestPromotionSetIds = this.getBestPromotionSetIds(groupedOrderItems, matchingPromotions);
    const bestPromotionSet = eligiblePromotions.filter((p) => bestPromotionSetIds?.promotionIds?.includes(p.id));

    const productInfo = await this.promotionService.validateProductIdsAndReturn(creatorUser.platformId, uniqueProductIds);

    const promotionBenefitsForItems = this.calculatePromotionBenefitsForEachItemInOrder(groupedOrderItems.map((item) => ({
      ...item,
      purchaseQuantity: purchaseQuantities.find((p) => p.productId === item.productId)?.purchaseQuantity ?? 0,
    })), bestPromotionSet);

    const promotionBenefitsForOrder = this.calculatePromotionBenefitsForOrder(orderItems.map((item) => ({
      ...item,
      group: productInfo.products.find((p) => p.id === item.productId)?.group as ProductGroup,
    })), promotionBenefitsForItems, bestPromotionSet);

    return {
      promotionBenefitsForItems,
      promotionBenefitsForOrder,
    };
  }

  // ----------------------------Validation Methods----------------------------

  private async validatePromotionsInCreateOrder(creatorUser: GetUserDto, filter: ApplyPromotionsForOrderDto) {
    const {
      promotionIds = [],
      voucherIds = [],
      // ambassadorVoucherId,
    } = filter;

    if (promotionIds?.length === 0 && voucherIds?.length === 0) {
      return [];
    }

    const { ambassadorVoucher, promotionIdsFromVouchers } = await this.validateVouchersAndReturn(creatorUser.platformId, voucherIds);

    // const eligiblePromotions = ambassadorVoucher ? await this.getAmbassadorVoucherForOrder(creatorUser, filter, ambassadorVoucher) : await this.getListPromotionsForOrder(creatorUser, filter);
    const eligiblePromotions = await this.getListPromotionsForOrder(creatorUser, filter, ambassadorVoucher);

    const allPromotionIds = [...promotionIds, ...promotionIdsFromVouchers];

    const validPromotions = await this.validatePromotionExistenceAndReturn(eligiblePromotions, allPromotionIds);

    if (validPromotions.length === 0) return [];

    await this.validateOncePromotionEachType(allPromotionIds, eligiblePromotions);

    await this.validateConcurrentConditionInPromotions(allPromotionIds, eligiblePromotions);

    return validPromotions;
  }

  private async validateVouchersAndReturn(platformId: number, voucherIds: number[]) {
    const vouchersFound = await this.promotionRepository.getVouchersFromListVoucherIds(platformId, voucherIds);

    if (vouchersFound.some((voucher) => voucher.promotion.promotionType !== PromotionType.CONVERTED_FROM_LOYALTY_POINTS
      && voucher.promotion.promotionType !== PromotionType.AMBASSADOR)) {
      throw new BaseException(Errors.ORDER.INVALID_VOUCHER_TYPE);
    }

    const ambassadorVouchers = vouchersFound.filter((voucher) => voucher.promotion.promotionType === PromotionType.AMBASSADOR);

    if (ambassadorVouchers.length > 1) {
      throw new BaseException(Errors.ORDER.MORE_THAN_ONE_AMBASSADOR_VOUCHER_FOUND);
    }

    const convertedFromLoyaltyPointsVouchers = vouchersFound.filter((voucher) => voucher.promotion.promotionType === PromotionType.CONVERTED_FROM_LOYALTY_POINTS);

    return {
      ambassadorVoucher: ambassadorVouchers[0],
      convertedFromLoyaltyPointsVouchers,
      promotionIdsFromVouchers: [...new Set(vouchersFound.map((voucher) => voucher.promotion.id))],
    };
  }

  private async validatePromotionExistenceAndReturn(
    eligiblePromotions: EligiblePromotionsForOrder[],
    promotionIds: number[],
  ) {
    const getPromotionsByIds = eligiblePromotions.filter((promotion) => promotionIds.includes(promotion.id));

    if (promotionIds.some((p) => !getPromotionsByIds.find((e) => e.id === p))) {
      return [];
      // throw new BaseException(Errors.ORDER.PROMOTION_NOT_FOUND);
    }

    return getPromotionsByIds;
  }

  private async validateOncePromotionEachType(promotionIds: number[], eligiblePromotions: EligiblePromotionsForOrder[]) {
    const productQuantityPromotions = eligiblePromotions
      .filter((p) => p.type === PromotionType.PRODUCT_QUANTITY)
      .filter((p) => promotionIds.includes(p.id));

    const purchaseQuantityPromotions = eligiblePromotions
      .filter((p) => p.type === PromotionType.PURCHASE_QUANTITY)
      .filter((p) => promotionIds.includes(p.id));

    if (productQuantityPromotions.length > 1 || purchaseQuantityPromotions.length > 1) {
      throw new BaseException(Errors.ORDER.ONCE_PROMOTION_EACH_TYPE);
    }
  }

  private async validateConcurrentConditionInPromotions(promotionIds: number[], eligiblePromotions: EligiblePromotionsForOrder[]) {
    let countConcurrentPromotion = 0;
    promotionIds.forEach((promotionId) => {
      const promotion = eligiblePromotions.find((p) => p.id === promotionId);
      if (!promotion?.appliedWithOtherTypes) {
        countConcurrentPromotion += 1;
      }
    });

    if (countConcurrentPromotion && eligiblePromotions.length > 1) {
      throw new BaseException(Errors.ORDER.PROMOTION_NOT_CONCURRENT);
    }
  }

  // ----------------------------Calculation Promotion Benefits Methods----------------------------

  private getListPromotionsWithTotalPromotionDiscountAndOverBudgetStatus(
    eligiblePromotions: EligiblePromotionsForOrder[],
    orderItems: OrderItem[],
  ): EligiblePromotionsForOrderWithTotalPromotionDiscountAndOverBudgetStatus[] {
    return eligiblePromotions.map((promotion) => {
      let totalPromotionDiscount = 0;
      let overBudget = false;

      switch (promotion.type) {
        case PromotionType.PRODUCT_QUANTITY: {
          let thisPromotionTotalDiscount = 0;

          promotion.benefits.productQuantity.forEach((voucher) => {
            orderItems.forEach((item) => {
              if (voucher.productId === Number(item.productId)) {
                const actualDiscount = (voucher.discountAmount ? voucher.discountAmount : voucher.discountRate * item.sellingPrice) * item.quantity;
                thisPromotionTotalDiscount += actualDiscount;
              }
            });
          });

          totalPromotionDiscount += thisPromotionTotalDiscount;
          overBudget = (Number(promotion.spentAmount) + thisPromotionTotalDiscount) > Number(promotion.budget);
        }
          break;

        case PromotionType.PURCHASE_QUANTITY: {
          let thisPromotionTotalDiscount = 0;

          promotion.benefits.purchaseQuantity.forEach((voucher) => {
            orderItems.forEach((item) => {
              voucher.conditionProductIds.forEach((conditionProductId) => {
                if (conditionProductId === Number(item.productId)) {
                  const actualDiscount = (voucher.discountAmount ? voucher.discountAmount : voucher.discountRate * item.sellingPrice) * item.quantity;
                  thisPromotionTotalDiscount += actualDiscount;
                }
              });
            });

            totalPromotionDiscount += thisPromotionTotalDiscount;
            overBudget = (Number(promotion.spentAmount) + thisPromotionTotalDiscount) > Number(promotion.budget);
          });
        }
          break;

          // ADD MORE PROMOTION TYPE HERE

        case PromotionType.ORDER:
          totalPromotionDiscount = promotion.benefits.orderAmount[0].maxDiscountAmount;
          overBudget = promotion.budget ? (Number(promotion.spentAmount) + totalPromotionDiscount) > Number(promotion.budget) : false;

          break;

        default:
          break;
      }

      return {
        ...promotion,
        overBudget,
        totalPromotionDiscount,
      };
    });
  }

  private calculatePromotionBenefitsForEachItemInOrder(orderItems: {
    productId: number;
    quantity: number;
    sellingPrice: number;
    purchaseQuantity: number;
  }[], eligiblePromotions: EligiblePromotionsForOrder[]) {
    if (eligiblePromotions.length === 0) {
      return orderItems.map((item) => ({
        ...item,
        promotion: {
          discountAmount: 0,
          info: [],
        },
      }));
    }

    const orderItemWithPromotion = orderItems.map((item) => {
      let totalVoucherDiscount: number = 0;
      const promotionInfo: PromotionInfo[] = [];

      eligiblePromotions.forEach((p) => {
        const { benefits, ...rest } = p;

        const validVoucher = this.getValidVoucherBasedOnPromotionType(p, item);

        const actualDiscount = this.getActualDiscountByVoucherAndOrderItem(validVoucher, item);

        if (validVoucher) {
          promotionInfo.push({
            ...rest,
            voucher: {
              ...validVoucher,
              actualDiscount,
            },
          });

          totalVoucherDiscount += actualDiscount;
        }
      });

      return {
        ...item,
        promotion: {
          discountAmount: totalVoucherDiscount,
          info: promotionInfo,
        },
      };
    });

    return orderItemWithPromotion;
  }

  private calculatePromotionBenefitsForOrder(
    orderItems: {
      productId: number;
      quantity: number;
      sellingPrice: number;
      discountAmount?: number;
      discountRate?: number;
      group: ProductGroup;
    }[],
    promotionBenefitsForItems: {
      productId: number;
      promotion: {
        discountAmount: number;
      };
    }[],
    eligiblePromotions: EligiblePromotionsForOrder[],
    voucherIds?: number[],

  ) {
    const promotionBenefitsForOrder: PromotionInfo[] = eligiblePromotions.flatMap((promotion) => {
      switch (promotion.type) {
        case PromotionType.AMBASSADOR: {
          const totalServiceAmount = orderItems.filter((item) => item.group === ProductGroup.SERVICE).reduce((acc, item) => {
            const finalPrice = item.sellingPrice - (item.discountAmount ?? 0) -
              (item.discountRate ? (item.sellingPrice * item.discountRate) / 100 : 0)
              - (promotionBenefitsForItems.find((p) => p.productId === item.productId)?.promotion.discountAmount ?? 0);
            return acc + finalPrice * item.quantity;
          }, 0);

          if (totalServiceAmount < AMBASSADOR.TOTAL_SERVICE_MINIMUM_AMOUNT_IN_ORDER) {
            throw new BaseException(Errors.PROMOTION.TOTAL_SERVICE_MINIMUM_AMOUNT_NOT_REACHED);
          }

          return [{
            ...promotion,
            voucher: {
              ...promotion.benefits.ambassador[0],
              actualDiscount: AMBASSADOR.DISCOUNT_AMOUNT,
            },
          }];
        }

        case PromotionType.CONVERTED_FROM_LOYALTY_POINTS: {
          if (!voucherIds) {
            const totalAmountInOrder = orderItems.reduce((acc, item) => {
              const finalPrice = item.sellingPrice - (item.discountAmount ?? 0) -
                (item.discountRate ? (item.sellingPrice * item.discountRate) / 100 : 0)
                - (promotionBenefitsForItems.find((p) => p.productId === item.productId)?.promotion.discountAmount ?? 0);
              return acc + finalPrice * item.quantity;
            }, 0);

            let nearestVoucher: {
              voucher: Voucher;
              distance: number;
            } = {
              voucher: promotion.benefits.convertedFromLoyaltyPoints[0],
              distance: Math.abs(totalAmountInOrder - promotion.benefits.convertedFromLoyaltyPoints[0].maxDiscountAmount),
            };

            promotion.benefits.convertedFromLoyaltyPoints.forEach((voucher) => {
              if (Math.abs(totalAmountInOrder - voucher.maxDiscountAmount) < nearestVoucher.distance) {
                nearestVoucher = {
                  voucher,
                  distance: Math.abs(totalAmountInOrder - voucher.maxDiscountAmount),
                };
              }
            });

            return [{
              ...promotion,
              voucher: {
                ...nearestVoucher.voucher,
                actualDiscount: nearestVoucher.voucher.maxDiscountAmount,
              },
            }];
          }

          return promotion.benefits.convertedFromLoyaltyPoints.filter((voucher) => voucherIds.includes(voucher.voucherId)).map((voucher) => ({
            ...promotion,
            voucher: {
              ...voucher,
              actualDiscount: voucher.maxDiscountAmount,
            },
          }));
        }

        default: return [];
      }
    });
    return promotionBenefitsForOrder;
  }

  private getValidVoucherBasedOnPromotionType(eligiblePromotion: EligiblePromotionsForOrder, item: {
    productId: number;
    quantity: number;
    sellingPrice: number;
    purchaseQuantity: number;
  }) {
    let validVoucher: Voucher | undefined;

    switch (eligiblePromotion.type) {
      case PromotionType.PRODUCT_QUANTITY: {
        validVoucher = eligiblePromotion.benefits.productQuantity.find((voucher) => voucher.productId === Number(item.productId));
        break;
      }

      case PromotionType.PURCHASE_QUANTITY: {
        validVoucher = eligiblePromotion.benefits.purchaseQuantity.find((v) =>
          this.checkRangeValueCondition(v.minQuantity, v.maxQuantity, item.purchaseQuantity)
          && v.conditionProductIds.includes(Number(item.productId)));
        break;
      }

      default:
        break;
    }

    return validVoucher;
  }

  private getActualDiscountByVoucherAndOrderItem(validVoucher: Voucher, item: {
    productId: number;
    quantity: number;
    sellingPrice: number;
    purchaseQuantity: number;
  }) {
    if (validVoucher) {
      const { discountAmount, discountRate } = validVoucher;
      let actualDiscount = 0;
      if (discountAmount) {
        actualDiscount = discountAmount;
      } else if (discountRate) {
        actualDiscount = item.sellingPrice * discountRate;
      }

      return actualDiscount;
    }

    return 0;
  }

  // ----------------------------Autofill Methods----------------------------

  private getBestPromotionSetIds(orderItems: OrderItem[], matchingPromotions: EligiblePromotionsForOrder[]) {
    const suitablePromotionSets: {
      promotionIds: number[];
      totalDiscount: number;
    }[] = [];

    // Check autofill with full concurrent promotions
    const concurrentPromotions = matchingPromotions.filter((p) => p.appliedWithOtherTypes);

    const suitableSetFromConcurrentPromotions = this.getSuitableSetFromConcurrentPromotions(orderItems, concurrentPromotions);

    if (suitableSetFromConcurrentPromotions) {
      suitablePromotionSets.push(suitableSetFromConcurrentPromotions);
    }

    // Check autofill with non-concurrent promotions
    const nonConcurrentPromotions = matchingPromotions.filter((p) => !p.appliedWithOtherTypes);

    const suitableSetFromNonConcurrentPromotions = this.getSuitableSetFromNonConcurrentPromotions(orderItems, nonConcurrentPromotions);

    if (suitableSetFromNonConcurrentPromotions) {
      suitablePromotionSets.push(suitableSetFromNonConcurrentPromotions);
    }

    const bestPromotionSetIds = suitablePromotionSets?.reduce((best, current) => (best.totalDiscount > current.totalDiscount ? best : current), {
      promotionIds: [],
      totalDiscount: 0,
    });

    return bestPromotionSetIds;
  }

  private getSuitableSetFromConcurrentPromotions(
    orderItems: OrderItem[],
    concurrentPromotions: EligiblePromotionsForOrder[],
  ) {
    if (concurrentPromotions.length === 0) {
      return null;
    }

    const concurrentPromotionSet: {
      promotionId: number;
      totalDiscount: number;
    }[] = this.getBestPromotionForEachPromotionTypes(
      orderItems,
      concurrentPromotions,
      true,
    );

    const suitablePromotionSets = {
      promotionIds: concurrentPromotionSet.map((p) => p.promotionId),
      totalDiscount: concurrentPromotionSet.reduce((acc, p) => acc + p.totalDiscount, 0),
    };

    return suitablePromotionSets;
  }

  private getSuitableSetFromNonConcurrentPromotions(
    orderItems: OrderItem[],
    nonConcurrentPromotions: EligiblePromotionsForOrder[],
  ) {
    if (nonConcurrentPromotions.length === 0) {
      return null;
    }

    const concurrentPromotionSet: {
      promotionId: number;
      totalDiscount: number;
    }[] = this.getBestPromotionForEachPromotionTypes(
      orderItems,
      nonConcurrentPromotions,
      false,
    );

    let maxDiscount = 0;
    let promotionId = 0;

    concurrentPromotionSet.forEach((p) => {
      if (p.totalDiscount > maxDiscount) {
        maxDiscount = p.totalDiscount;
        promotionId = p.promotionId;
      }
    });

    const suitablePromotionSets = {
      promotionIds: [promotionId],
      totalDiscount: maxDiscount,
    };

    return suitablePromotionSets;
  }

  private getBestPromotionForEachPromotionTypes(
    orderItems: OrderItem[],
    promotions: EligiblePromotionsForOrder[],
    concurrencyAllowed: boolean,
  ) {
    if (promotions.length === 0) {
      return null;
    }

    const promotionSets: {
      promotionId: number;
      totalDiscount: number;
    }[] = [];

    const productQuantityPromotions = promotions.filter((p) => p.type === PromotionType.PRODUCT_QUANTITY);

    if (productQuantityPromotions.length > 0) {
      let maxTotalDiscount = 0;
      let promotionId = 0;

      productQuantityPromotions.forEach((promotion) => {
        const vouchers = promotion.benefits.productQuantity;

        const productIds = vouchers?.map((v) => v.productId);

        const orderItemsMatchWithPromotion = orderItems
          .filter((item) => productIds.includes(item.productId));

        const totalDiscount = orderItemsMatchWithPromotion
          .reduce((acc, item) => {
            const voucher = vouchers.find((v) => v.productId === item.productId);
            const { discountAmount, discountRate } = voucher;

            const discount = acc + (discountAmount || discountRate * item.sellingPrice) * item.quantity;
            return discount;
          }, 0);

        if (totalDiscount > maxTotalDiscount) {
          maxTotalDiscount = totalDiscount;
          promotionId = promotion.id;
        }
      });

      promotionSets.push({
        promotionId,
        totalDiscount: maxTotalDiscount,
      });
    }

    const purchasePromotions = promotions.filter((p) => p.type === PromotionType.PURCHASE_QUANTITY);

    if (purchasePromotions.length > 0) {
      let maxTotalDiscount = 0;
      let promotionId = 0;

      purchasePromotions.forEach((promotion) => {
        const vouchers = promotion.benefits.purchaseQuantity;

        const productIds = vouchers?.map((v) => v.conditionProductIds).flat();

        const orderItemsMatchWithPromotion = orderItems
          .filter((item) => productIds.includes(item.productId));

        const totalDiscount = orderItemsMatchWithPromotion
          .reduce((acc, item) => {
            const voucher = vouchers.find((v) => v.conditionProductIds.includes(item.productId));
            const { discountAmount, discountRate } = voucher;

            const discount = acc + (discountAmount || discountRate * item.sellingPrice) * item.quantity;
            return discount;
          }, 0);

        if (totalDiscount > maxTotalDiscount) {
          maxTotalDiscount = totalDiscount;
          promotionId = promotion.id;
        }
      });

      promotionSets.push({
        promotionId,
        totalDiscount: maxTotalDiscount,
      });
    }

    const convertedFromLoyaltyPointsPromotions = promotions.filter((p) => p.type === PromotionType.CONVERTED_FROM_LOYALTY_POINTS);

    if (convertedFromLoyaltyPointsPromotions.length > 0) {
      const totalDiscountFromOtherPromotions = concurrencyAllowed ? promotionSets.reduce((acc, p) => acc + p.totalDiscount, 0) : 0;

      const totalOrder = orderItems.reduce((acc, item) => acc + (item.sellingPrice - item.discountAmount
        - (item.discountRate * item.sellingPrice) / 100) * item.quantity, 0) - totalDiscountFromOtherPromotions;

      let nearestPromotion: {
        promotionId: number;
        totalDiscount: number;
      } = {
        promotionId: convertedFromLoyaltyPointsPromotions[0].id,
        totalDiscount: convertedFromLoyaltyPointsPromotions[0].benefits.convertedFromLoyaltyPoints[0].maxDiscountAmount,
      };

      convertedFromLoyaltyPointsPromotions.forEach((promotion) => {
        const { maxDiscountAmount } = promotion.benefits.convertedFromLoyaltyPoints[0];

        if (Math.abs(totalOrder - maxDiscountAmount) < Math.abs(totalOrder - nearestPromotion.totalDiscount)) {
          nearestPromotion = {
            promotionId: promotion.id,
            totalDiscount: maxDiscountAmount,
          };
        }
      });

      promotionSets.push(nearestPromotion);
    }

    return promotionSets;
  }

  // ----------------------------Order Grpc Methods----------------------------

  private async getPurchaseQuantityInProductIdsByCustomerId(platformId: number, customerId: number, productIds: number[]): Promise<{
    productId: number;
    purchaseQuantity: number;
  }[]> {
    if (productIds.length === 0) {
      return [];
    }

    const getPurchaseQuantityInProductIdsByCustomerIdRequest = this.orderClient.getPurchaseQuantityInProductIdsByCustomerId(new GetPurchaseQuantityInProductIdsByCustomerIdRequest({
      platformId,
      customerId,
      productIds,
    }));

    const getPurchaseQuantityInProductIdsByCustomerIdResponse = new GetPurchaseQuantityInProductIdsByCustomerIdResponse(await firstValueFrom(getPurchaseQuantityInProductIdsByCustomerIdRequest));
    const result = getPurchaseQuantityInProductIdsByCustomerIdResponse.purchaseQuantities;

    return result;
  }

  // ----------------------------Utility Methods----------------------------

  private checkRangeValueCondition(minValue: number | null, maxValue: number | null, value: number) {
    if (minValue !== null && value < minValue) {
      return false;
    }
    if (maxValue !== null && value > maxValue) {
      return false;
    }
    return true;
  }

  async validateAmbassadorPromotionEligibility(platformId: number, customerId: number, orderItems: { productGroup: ProductGroup }[], voucher: PromotionServiceVoucher, orderId?: number) {
    if (voucher.expiredAt && voucher.expiredAt < new Date()) {
      throw new BaseException(Errors.PROMOTION.VOUCHER_EXPIRED);
    }

    if (voucher.customerId === customerId) {
      // const checkIfCustomerHasOrderWithVoucherIdRequest = new CheckIfCustomerHasOrderWithVoucherIdRequest({
      //   platformId,
      //   customerId,
      //   voucherId: voucher.id,
      // });

      // const checkIfCustomerHasOrderWithVoucherIdResponse = new CheckIfCustomerHasOrderWithVoucherIdResponse(
      //   await firstValueFrom(this.orderClient.checkIfCustomerHasOrderWithVoucherId(checkIfCustomerHasOrderWithVoucherIdRequest)),
      // );

      // if (checkIfCustomerHasOrderWithVoucherIdResponse.order && checkIfCustomerHasOrderWithVoucherIdResponse.order.id !== orderId) {
      //   throw new BaseException(Errors.PROMOTION.CUSTOMER_ALREADY_USED_THIS_AMBASSADOR_VOUCHER);
      // }
      throw new BaseException(Errors.PROMOTION.CUSTOMER_CANNOT_USE_THEIR_OWN_AMBASSADOR_VOUCHER);
    } else {
      const findFirstOrderWithAtLeastOneServiceRequest = new FindFirstOrderWithAtLeastOneServiceRequest({
        platformId,
        customerId,
      });

      const findFirstOrderWithAtLeastOneServiceResponse = new FindFirstOrderWithAtLeastOneServiceResponse(
        await firstValueFrom(this.orderClient.findFirstOrderWithAtLeastOneService(findFirstOrderWithAtLeastOneServiceRequest)),
      );

      if (findFirstOrderWithAtLeastOneServiceResponse.order) {
        if (!orderId || findFirstOrderWithAtLeastOneServiceResponse.order.id !== orderId) {
          throw new BaseException(Errors.PROMOTION.CUSTOMER_ALREADY_HAS_ORDER_WITH_SERVICE);
        }
      }
    }

    const hasService = orderItems.some((item) => item.productGroup === ProductGroup.SERVICE);

    if (!hasService) {
      throw new BaseException(Errors.PROMOTION.ORDER_ITEMS_DO_NOT_CONTAIN_SERVICE);
    }

    return true;
  }

  groupOrderItemsByProductId(orderItems: {
    productId: number;
    quantity: number;
    sellingPrice: number;
    discountAmount?: number;
    discountRate?: number;
  }[]) {
    return orderItems.reduce((acc, item) => {
      const existingItem = acc.find((group) => group.productId === item.productId);
      if (existingItem) {
        existingItem.quantity += item.quantity;
      } else {
        acc.push({
          productId: item.productId,
          quantity: item.quantity,
          sellingPrice: item.sellingPrice,
        });
      }
      return acc;
    }, [] as {
      productId: number;
      quantity: number;
      sellingPrice: number;
    }[]);
  }
}
