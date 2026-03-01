import { Prisma, PromotionServiceVoucher } from '@prisma/client';

export namespace Repository {
  export type GetPromotionBenefitsParams = {
    platformId : number;
    promotionId: number;
    productId?: number; // Currently, used for filtering productId in promotion benefits (type: ITEMS_QUANTITY_DISCOUNT)
    page: number;
    pageSize: number;
  };

  export type GetPromotionBenefitsData = {
    benefits: PromotionServiceVoucher[] | Prisma.PromotionServiceVoucherGetPayload<{ include: { gifts: true } }>[];
    total: number;
    page: number;
    pageSize: number;
  };

  export type CreateItemsQuantityDiscountBenefitData = {
    platformId: number;
    promotionId: number;
    productId: number;
    sku: string;
    skuName: string;
    minQuantity: number;
    maxQuantity: number | null;
    discountAmount: number | null;
    discountRate: number | null;
  };
}
