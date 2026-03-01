import { PromotionType } from '@prisma/client';

export namespace Service {
  export type GetPromotionBenefitsParams = {
    platformId : number;
    promotionId: number;
    page?: number;
    pageSize?: number;
    productId?: number; // Currently, used for filtering productId in promotion benefits (type: ITEMS_QUANTITY_DISCOUNT)
  };

  export type GetPromotionBenefitsData = {
    platformId: number;
    promotionId: number;
    promotionType: PromotionType;
    promotionCode: string;
    benefits: GetPromotionBenefitsDataBenefits;
    total: number;
    totalPage: number;
    page: number;
    pageSize: number;
  };

  export type GetPromotionBenefitsDataBenefits = {
    orderDiscount: OrderDiscountBenefit[] | null;
    itemsQuantityDiscount: ItemsQuantityDiscountBenefit[] | null;
    purchaseQuantityDiscount: PurchaseQuantityDiscountBenefit[] | null;
    voucherDiscount: VoucherDiscountBenefit[] | null;
    voucherGift: VoucherGiftBenefit[] | null;
    giftBasedOnOrder: GiftBasedOnOrderBenefit[] | null;
    giftBasedOnItem: GiftBasedOnItemsBenefit[] | null;
  };

  type OrderDiscountBenefit = {
    id: number;
    minOrderValue: number;
    maxOrderValue: number;
    discountRate: number;
  };

  type ItemsQuantityDiscountBenefit = {
    id: number;
    productId: number;
    productName: string;
    sku: string;
    minQuantity: number;
    maxQuantity: number | null;
    discountRate: number | null;
    discountAmount: number | null;
  };

  type PurchaseQuantityDiscountBenefit = {
    id: number;
    minQuantity: number;
    maxQuantity: number | null;
    discountRate: number | null;
    discountAmount: number | null;
  };

  type VoucherDiscountBenefit = {
    id: number;
    code: string;
    usageLimit: number;
    discountRate: number;
    maxDiscountAmount: number;
    issueStart: Date;
    issueEnd: Date;
    usedCount: number;
  };

  type VoucherGiftBenefit = {
    id: number;
    code: string;
    usageLimit: number;
    issueStart: Date;
    issueEnd: Date;
    usedCount: number;
    giftItems: GiftItem[];
  };

  type GiftBasedOnOrderBenefit = {
    id: number;
    minOrderValue: number;
    maxOrderValue: number;
    giftItems: GiftItem[];
  };

  type GiftBasedOnItemsBenefit = {
    id: number;
    items: {
      productId: number;
      sku: string;
      minQuantity: number;
      maxQuantity: number;
    }[];
    giftItems: GiftItem[];
  };

  type GiftItem = {
    productId: number;
    sku: string;
    quantity: number;
  };

  export type GetTemplateImportItemsQuantityDiscountData = {
    items: {
      sku: string;
      skuName: string;
      minQuantity: number;
      maxQuantity: number | null;
      unitDiscount: string;
      discountAmount: number;
    }[];
  };

  export type ImportItemsQuantityDiscountPromotionBenefitsParams = {
    platformId: number;
    promotionId: number;
    items : ImportItemsQuantityDiscountBenefitItem[];
  };

  export type ImportItemsQuantityDiscountBenefitItem = {
    sku: string;
    skuName: string | null;
    minQuantity: number;
    maxQuantity: number | null;
    unitDiscount: string;
    discountAmount: number;
  };
}
