import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma, PromotionStatus, PromotionType } from '@prisma/client';

type FindPromotionsForOrderParams = {
  branchId?: number;
  customerId?: number;
  customerGroupId?: number;
  customerTierId?: number;
  orderItems: OrderItems[];
  oldVoucherIds?: number[];
};

type OrderItems = {
  productId: number;
  productBrandId?: number;
  productCategoryIds?: number[];
  quantity: number;
  sellingPrice: number;
  purchaseQuantity?: number;
  discountAmount?: number;
  discountRate?: number;
};

type Promotion = {
  id: number;
  platformId: number;
  code?: string;
  name: string;
  description?: string;
  type: string;
  status: string;
  budget: number;
  spentAmount: number;
  startDate: Date;
  endDate: Date;
  appliedWithOtherTypes: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type Voucher = {
  voucherId: number;
  voucherCode: string;

  minQuantity?: number;
  maxQuantity?: number;

  discountAmount?: number;
  discountRate?: number;

  maxDiscountAmount?: number;

  productId?: number;
  productName?: string;
  sku?: string;

  conditionProductId?: number;
  conditionProductIds?: number[];

  customerId?: number;
};

export type EligiblePromotionsForOrder = Promotion & {
  benefits?: {
    orderAmount?: Voucher[];
    productQuantity?: Voucher[];
    discountVoucher?: Voucher[];
    gift?: Voucher[];
    giftBasedOnOrderAmount?: Voucher[];
    giftBasedOnProductQuantity?: Voucher[];
    purchaseQuantity?: Voucher[];
    ambassador?: Voucher[];
    convertedFromLoyaltyPoints?: Voucher[];
  };
};

export type EligiblePromotionsForOrderWithTotalPromotionDiscountAndOverBudgetStatus = EligiblePromotionsForOrder & {
  totalPromotionDiscount?: number;
  overBudget?: boolean;
};

@Injectable()
export class PromotionsForOrderRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async findEligiblePromotionsForOrder(platformId: number, filter: FindPromotionsForOrderParams): Promise<EligiblePromotionsForOrder[]> {
    const [
      promotionVouchersBasedOnProductQuantity,
      promotionVouchersBasedOnPurchaseQuantity,
      promotionVouchersConvertedFromLoyaltyPoints,
    ] = await Promise.all([
      this.findPromotionVouchersForOrderBasedOnProductQuantity(platformId, filter),
      Promise.all(
        filter?.orderItems.map((item) => this.findPromotionVouchersForOrderBasedOnPurchaseQuantity(platformId, { ...filter, orderItems: [item] })),
      ).then((promises) => promises.flat()),
      this.findPromotionVouchersForOrderConvertedFromLoyaltyPoints(platformId, filter),
    ]);

    const groupedPromotionsBasedOnProductQuantity = this.groupPromotionVouchersIntoPromotionsBasedOnProductQuantity(promotionVouchersBasedOnProductQuantity, 'productQuantity');
    const groupedPromotionsBasedOnPurchaseQuantity = this.groupPromotionVouchersIntoPromotions(promotionVouchersBasedOnPurchaseQuantity, 'purchaseQuantity');
    const groupedPromotionsConvertedFromLoyaltyPoints = this.groupPromotionVouchersConvertedFromLoyaltyPointsIntoPromotions(promotionVouchersConvertedFromLoyaltyPoints);

    return [
      ...groupedPromotionsBasedOnProductQuantity,
      ...groupedPromotionsBasedOnPurchaseQuantity,
      ...groupedPromotionsConvertedFromLoyaltyPoints,
    ];
  }

  async findPromotionVouchersForOrderBasedOnProductQuantity(platformId: number, filter: FindPromotionsForOrderParams):
  Promise<(Promotion & Voucher)[]> {
    const {
      branchId, customerId, customerGroupId, customerTierId, orderItems,
    } = filter;

    const orderItemsValues = orderItems.map((item) => [item.productId, item.quantity]);

    const promotionVouchers = await this.prismaService.$queryRaw<any[]>(Prisma.sql`
      WITH order_items AS (
        SELECT * FROM (VALUES
          ${Prisma.join(
    orderItemsValues.map(
      (item) => Prisma.sql`(${item[0]}::INT, ${item[1]}::INT)`,
    ),
  )}
        ) AS oi(product_id, quantity)
      ),
      branch_cond as (
        SELECT DISTINCT psbc.promotion_id
        FROM promotion_service_branch_conditions psbc
        WHERE branch_id IN (${branchId})
      ),
      ${this.createCTEForPromotionsFilteredByCustomer(customerId, customerGroupId, customerTierId)}
      SELECT 
        p.id AS id,
        p.platform_id AS platform_id,
        p.name AS name,
        p.description AS description,
        p.code AS code,
        p.promotion_type AS type,
        p.promotion_status AS status,
        p.budget AS budget,
        p.spent_amount AS spent_amount,
        p.start_date AS start_date,
        p.end_date AS end_date,
        p.is_active AS is_active,
        p.created_at AS created_at,
        p.updated_at AS updated_at,
        p.applied_with_other_types AS applied_with_other_types,
        v.id AS voucher_id,
        v.code AS voucher_code,
        v.min_quantity AS min_quantity,
        v.max_quantity AS max_quantity,
        v.discount_amount AS discount_amount,
        v.discount_rate AS discount_rate,
        v.product_id AS product_id,
        v.product_name AS product_name,
        v.sku AS sku
      FROM promotion_service_promotions p
      LEFT JOIN promotion_service_vouchers v
        ON p.id = v.promotion_id
      JOIN order_items oi
        ON v.product_id = oi.product_id
        AND (
          (v.min_quantity IS NULL AND v.max_quantity > oi.quantity)
          OR (v.max_quantity IS NULL AND v.min_quantity <= oi.quantity)
          OR (v.min_quantity IS NOT NULL AND v.max_quantity IS NOT NULL AND oi.quantity >= v.min_quantity AND oi.quantity < v.max_quantity)
        )
      JOIN customer_conditions rpi
        ON p.id = rpi.promotion_id
      WHERE CAST(p.promotion_status AS TEXT) = ${PromotionStatus.ACTIVE}
      AND p.platform_id = ${platformId}
      AND p.is_active = true
      AND CAST(p.promotion_type AS TEXT) = ${PromotionType.PRODUCT_QUANTITY};
    `);

    const camelCasePromotionVouchers = promotionVouchers.map((pV) => ({
      id: pV.id,
      platformId: pV.platform_id,
      name: pV.name,
      description: pV.description,
      code: pV.code,
      type: pV.type,
      status: pV.status,
      budget: pV.budget,
      spentAmount: pV.spent_amount,
      startDate: pV.start_date,
      endDate: pV.end_date,
      appliedWithOtherTypes: pV.applied_with_other_types,
      isActive: pV.is_active,
      createdAt: pV.created_at,
      updatedAt: pV.updated_at,
      voucherId: pV.voucher_id,
      voucherCode: pV.voucher_code,
      minQuantity: pV.min_quantity,
      maxQuantity: pV.max_quantity,
      discountAmount: pV.discount_amount,
      discountRate: pV.discount_rate,
      productId: pV.product_id,
      productName: pV.product_name,
      sku: pV.sku,
    }));

    return camelCasePromotionVouchers;
  }

  private groupPromotionVouchersIntoPromotionsBasedOnProductQuantity(
    promotionVouchers: (Promotion & Voucher)[],
    type: 'productQuantity',
  ): EligiblePromotionsForOrder[] {
    const groupedPromotions = promotionVouchers.reduce((acc, item) => {
      const {
        // eslint-disable-next-line @typescript-eslint/naming-convention
        id, platformId, code, name, description, type: promotionType,
        status: promotionStatus, budget, spentAmount, startDate,
        endDate, isActive, createdAt, updatedAt, appliedWithOtherTypes,
        ...voucher
      } = item;

      let promotion = acc.find((p) => p.id === id);

      if (!promotion) {
        promotion = {
          id,
          platformId,
          name,
          description,
          code,
          type: promotionType,
          status: promotionStatus,
          appliedWithOtherTypes,
          budget,
          spentAmount,
          startDate,
          endDate,
          isActive,
          createdAt,
          updatedAt,
          benefits: {
            [type]: [],
          },
        };
        acc.push(promotion);
      }

      promotion.benefits[type].push({
        ...voucher,
      });
      return acc;
    }, []);

    return groupedPromotions;
  }

  async findPromotionVouchersForOrderBasedOnPurchaseQuantity(platformId: number, filter: FindPromotionsForOrderParams):
  Promise<(Promotion & Voucher)[]> {
    const {
      branchId, customerId, customerGroupId, customerTierId, orderItems,
    } = filter;

    const query = Prisma.sql`
      WITH
      ${this.createCTEForPromotionsFilteredByBranch(branchId)},
      ${this.createCTEForPromotionsFilteredByProduct(orderItems)},
      ${this.createCTEForPromotionsFilteredByCustomer(customerId, customerGroupId, customerTierId)}
    ${this.createMainQuery()}
      ${this.queryWithProductCondition()}
      where (
        (oi.purchase_quantity >= v.min_quantity and oi.purchase_quantity < v.max_quantity)
      OR (oi.purchase_quantity >= v.min_quantity and v.max_quantity is null)
      OR (v.min_quantity is null and oi.purchase_quantity < v.max_quantity)
      )
      ${this.whereConditionsForMainQuery(platformId, PromotionType.PURCHASE_QUANTITY, { prefixWhere: false })}
  `;

    const promotionVouchers = await this.prismaService.$queryRaw<any[]>(query);

    const camelCasePromotionVouchers = this.convertToCamelCasePromotionVouchers(promotionVouchers);

    return camelCasePromotionVouchers;
  }

  async findPromotionVouchersForOrderConvertedFromLoyaltyPoints(platformId: number, filter: FindPromotionsForOrderParams):
  Promise<(Promotion & Voucher)[]> {
    const {
      customerId, oldVoucherIds,
    } = filter;

    const promotionVouchers = await this.prismaService.promotionServiceVoucher.findMany({
      where: {
        customerId,
        OR: [
          { isActive: true },
          ...(oldVoucherIds?.length > 0 ? [{
            id: {
              in: oldVoucherIds,
            },
          }] : []),
        ],
        promotion: {
          platformId,
          promotionType: PromotionType.CONVERTED_FROM_LOYALTY_POINTS,
          promotionStatus: PromotionStatus.ACTIVE,
        },
      },
      include: {
        promotion: true,
      },
    });

    return promotionVouchers.map((pV) => ({
      id: pV.promotion.id,
      platformId: pV.promotion.platformId,
      name: pV.promotion.name,
      description: pV.promotion.description,
      code: pV.promotion.code,
      type: pV.promotion.promotionType,
      status: pV.promotion.promotionStatus,
      budget: Number(pV.promotion.budget),
      spentAmount: Number(pV.promotion.spentAmount),
      startDate: pV.promotion.startDate,
      endDate: pV.promotion.endDate,
      appliedWithOtherTypes: pV.promotion.appliedWithOtherTypes,
      isActive: pV.promotion.isActive,
      createdAt: pV.promotion.createdAt,
      updatedAt: pV.promotion.updatedAt,
      voucherId: pV.id,
      voucherCode: pV.code,
      minQuantity: pV.minQuantity,
      maxQuantity: pV.maxQuantity,
      maxDiscountAmount: pV.maxDiscountAmount,
    }));
  }

  private createCTEForPromotionsFilteredByBranch(branchId: number): Prisma.Sql {
    return Prisma.sql`
      branch_cond as (
        SELECT DISTINCT psbc.promotion_id
        FROM promotion_service_branch_conditions psbc
        WHERE branch_id IN (${branchId})
      )
    `;
  }

  private createCTEForPromotionsFilteredByProduct(orderItems: OrderItems[]): Prisma.Sql {
    return Prisma.sql`
      ${this.createOrderItemsCTE(orderItems)},
      product_conditions AS (
        SELECT DISTINCT p.promotion_id
        FROM branch_cond p
        WHERE EXISTS (
            SELECT 1
            FROM promotion_service_product_id_conditions pspic
            WHERE p.promotion_id = pspic.promotion_id
            AND pspic.product_id IN (SELECT product_id FROM order_items)
            AND pspic.is_active = true
        )
        
        OR EXISTS (
            SELECT 1
            FROM promotion_service_product_brand_conditions pspbc
            WHERE p.promotion_id = pspbc.promotion_id
            AND pspbc.brand_id IN (SELECT product_brand_id FROM order_items WHERE product_brand_id IS NOT NULL)
            AND pspbc.is_active = true
        )
        
        OR EXISTS (
            SELECT 1
            FROM promotion_service_product_category_conditions pspcc
            WHERE p.promotion_id = pspcc.promotion_id
            AND pspcc.product_category_id::integer IN (
                SELECT UNNEST(product_category_ids)::integer 
                FROM order_items
            )
            AND pspcc.is_active = true
        )
        
        UNION ALL
        
        -- No product conditions
        SELECT p.promotion_id
        FROM branch_cond p
        WHERE NOT EXISTS (
            SELECT 1 FROM promotion_service_product_id_conditions WHERE promotion_id = p.promotion_id AND is_active = true
        )
        AND NOT EXISTS (
            SELECT 1 FROM promotion_service_product_brand_conditions WHERE promotion_id = p.promotion_id AND is_active = true
        )
        AND NOT EXISTS (
            SELECT 1 FROM promotion_service_product_category_conditions WHERE promotion_id = p.promotion_id AND is_active = true
        )
)
    `;
  }

  private createCTEForPromotionsFilteredByCustomer(customerId: number, customerGroupId: number, customerTierId: number): Prisma.Sql {
    return Prisma.sql`
        customer_conditions AS (
          SELECT DISTINCT p.promotion_id
          FROM branch_cond p
          WHERE EXISTS (
              SELECT 1
              FROM promotion_service_customer_id_conditions pscic
              WHERE p.promotion_id = pscic.promotion_id
              AND pscic.customer_id = ${customerId}
              AND pscic.is_active = true
          )
          
          OR EXISTS (
              SELECT 1
              FROM promotion_service_customer_group_conditions pscgc
              WHERE p.promotion_id = pscgc.promotion_id
              AND pscgc.customer_group_id = ${customerGroupId}
              AND pscgc.is_active = true
          )
          
          OR EXISTS (
              SELECT 1
              FROM promotion_service_customer_tier_conditions psctc
              WHERE p.promotion_id = psctc.promotion_id
              AND psctc.customer_tier_id = ${customerTierId}
              AND psctc.is_active = true
          )
          
          UNION ALL
          
          -- No customer conditions
          SELECT p.promotion_id
          FROM branch_cond p
          WHERE NOT EXISTS (
              SELECT 1 FROM promotion_service_customer_id_conditions WHERE promotion_id = p.promotion_id AND is_active = true
          )
          AND NOT EXISTS (
              SELECT 1 FROM promotion_service_customer_group_conditions WHERE promotion_id = p.promotion_id AND is_active = true  
          )
          AND NOT EXISTS (
              SELECT 1 FROM promotion_service_customer_tier_conditions WHERE promotion_id = p.promotion_id AND is_active = true
          )
      )
    `;
  }

  private createOrderItemsCTE(orderItems: OrderItems[]): Prisma.Sql {
    const orderItemsValues = orderItems.map((item) => [item.productId, item.productBrandId, item.productCategoryIds, item.quantity, item.purchaseQuantity]);

    return Prisma.sql`
      order_items AS (
        SELECT * FROM (VALUES
          ${Prisma.join(
    orderItemsValues.map(
      (item) => Prisma.sql`(${item[0]}, ${item[1]}, ARRAY[${item[2]}], ${item[3]}, ${item[4]})`,
    ),
  )}
        ) AS oi(product_id, product_brand_id, product_category_ids, quantity, purchase_quantity)
      )
    `;
  }

  private createMainQuery(): Prisma.Sql {
    return Prisma.sql`
      SELECT 
        p.id AS id,
        p.platform_id AS platform_id,
        p.name AS name,
        p.description AS description,
        p.code AS code,
        p.promotion_type AS type,
        p.promotion_status AS status,
        p.budget AS budget,
        p.spent_amount AS spent_amount,
        p.start_date AS start_date,
        p.end_date AS end_date,
        p.applied_with_other_types AS applied_with_other_types,
        p.is_active AS is_active,
        p.created_at AS created_at,
        p.updated_at AS updated_at,
        v.id AS voucher_id,
        v.code AS voucher_code,
        v.min_quantity AS min_quantity,
        v.max_quantity AS max_quantity,
        v.discount_amount AS discount_amount,
        v.discount_rate AS discount_rate,
        v.sku AS sku,
        oi.product_id AS condition_product_id
      FROM promotion_service_promotions p
      LEFT JOIN promotion_service_vouchers v ON p.id = v.promotion_id
    `;
  }

  private queryWithProductCondition(): Prisma.Sql {
    return Prisma.sql`
      INNER JOIN (
          SELECT DISTINCT pc.promotion_id
          FROM product_conditions pc
          INNER JOIN customer_conditions cc USING (promotion_id)
      ) relevant_promos ON p.id = relevant_promos.promotion_id
      CROSS JOIN order_items oi
    `;
  }

  private whereConditionsForMainQuery(platformId: number, promotionType: PromotionType, included: {
    prefixWhere: boolean,
  }): Prisma.Sql {
    if (included.prefixWhere) {
      return Prisma.sql`WHERE CAST(p.promotion_status AS TEXT) = ${PromotionStatus.ACTIVE}
        AND p.platform_id = ${platformId}
        AND p.is_active = true
        AND CAST(p.promotion_type AS TEXT) = ${promotionType}`;
    }

    return Prisma.sql`AND CAST(p.promotion_status AS TEXT) = ${PromotionStatus.ACTIVE}
      AND p.platform_id = ${platformId}
      AND p.is_active = true
      AND CAST(p.promotion_type AS TEXT) = ${promotionType}`;
  }

  private convertToCamelCasePromotionVouchers(promotionVouchers: any[]): any[] {
    const camelCasePromotionVouchers = promotionVouchers.map((pV) => ({
      id: pV.id,
      platformId: pV.platform_id,
      name: pV.name,
      description: pV.description,
      code: pV.code,
      type: pV.type,
      status: pV.status,
      budget: pV.budget,
      spentAmount: pV.spent_amount,
      startDate: pV.start_date,
      endDate: pV.end_date,
      appliedWithOtherTypes: pV.applied_with_other_types,
      isActive: pV.is_active,
      createdAt: pV.created_at,
      updatedAt: pV.updated_at,
      voucherId: pV.voucher_id,
      voucherCode: pV.voucher_code,
      minQuantity: pV.min_quantity,
      maxQuantity: pV.max_quantity,
      discountAmount: pV.discount_amount,
      discountRate: pV.discount_rate,
      sku: pV.sku,
      conditionProductId: pV.condition_product_id,
    }));

    return camelCasePromotionVouchers;
  }

  private groupPromotionVouchersIntoPromotions(
    promotionVouchers: (Promotion & Voucher)[],
    type: 'purchaseQuantity' | 'orderAmount' | 'discountVoucher' | 'gift' | 'giftBasedOnOrderAmount' | 'giftBasedOnProductQuantity',
  ): EligiblePromotionsForOrder[] {
    const groupedPromotions = promotionVouchers.reduce((acc, item) => {
      const {
        id, platformId, code, name, description,
        type: promotionType, status: promotionStatus, appliedWithOtherTypes,
        budget, spentAmount, startDate, endDate, isActive, createdAt, updatedAt,
        ...voucher
      } = item;

      let promotion = voucher.customerId ? null : acc.find((p) => p.id === id);

      if (promotion) {
        const existingVoucher = promotion.benefits[type].find((benefit) => benefit.voucherId === voucher.voucherId);

        if (existingVoucher) {
          if (!existingVoucher.conditionProductIds.includes(Number(voucher.conditionProductId))) {
            existingVoucher.conditionProductIds = [...existingVoucher.conditionProductIds, Number(voucher.conditionProductId)];
          }
        } else {
          promotion.benefits[type].push({
            ...voucher,
            conditionProductId: undefined,
            conditionProductIds: [Number(voucher.conditionProductId)],
          });
        }
      } else {
        promotion = {
          id,
          platformId,
          name,
          description,
          code,
          type: promotionType,
          status: promotionStatus,
          budget,
          spentAmount,
          startDate,
          endDate,
          appliedWithOtherTypes,
          isActive,
          createdAt,
          updatedAt,
          benefits: {
            [type]: [
              {
                ...voucher,
                conditionProductId: undefined,
                conditionProductIds: [Number(voucher.conditionProductId)],
              },
            ],
          },
        };

        acc.push(promotion);
      }

      return acc;
    }, []);

    return groupedPromotions;
  }

  private groupPromotionVouchersConvertedFromLoyaltyPointsIntoPromotions(
    promotionVouchers: (Promotion & Voucher)[],
  ): EligiblePromotionsForOrder[] {
    const groupedPromotions = promotionVouchers.reduce((acc, item) => {
      const {
        id, platformId, code, name, description,
        type: promotionType, status: promotionStatus, appliedWithOtherTypes,
        budget, spentAmount, startDate, endDate, isActive, createdAt, updatedAt,
        ...voucher
      } = item;

      let promotion = acc.find((p) => p.id === id);

      if (promotion) {
        promotion.benefits.convertedFromLoyaltyPoints.push({
          ...voucher,

        });
      } else {
        promotion = {
          id,
          platformId,
          name,
          description,
          code,
          type: promotionType,
          status: promotionStatus,
          budget,
          spentAmount,
          startDate,
          endDate,
          appliedWithOtherTypes,
          isActive,
          createdAt,
          updatedAt,
          benefits: {
            convertedFromLoyaltyPoints: [
              {
                ...voucher,
              },
            ],
          },
        };

        acc.push(promotion);
      }

      return acc;
    }, []);

    return groupedPromotions;
  }
  // async findAmbassadorPromotion(platformId: number, voucherId: number) {
  //   return this.prismaService.promotionServicePromotion.findFirst({
  //     where: {
  //       platformId,
  //       promotionType: PromotionType.AMBASSADOR,
  //       vouchers: {
  //         some: {
  //           id: voucherId,
  //         },
  //       },
  //     },
  //   });
  // }

  // async findVoucherById(platformId: number, voucherId: number) {
  //   return this.prismaService.promotionServiceVoucher.findFirst({
  //     where: {
  //       platformId,
  //       id: voucherId,
  //     },
  //   });
  // }
}
