import moment from 'moment-timezone';

export function recipePurchaseServicePrice(sellingPrice: number, discountRate: number, discountAmount: number) {
  return sellingPrice - (((sellingPrice * discountRate) / 100) + discountAmount);
}

export function recipeCommissionRate(rating: number, note: string) {
  if (rating === 5 && note?.length > 0) return 2;
  if (rating === 5) return 1.5;
  return 1;
}

export function recipeCommissionReceivedAmount(price, { commissionRate, commissionCash }, quantity) {
  return (commissionRate * price + commissionCash) * quantity;
}
// Price is the price after discount
export function recipeCommissionOriginal(price: number, commission: any) {
  const commissionRate = commission?.commissionRate ?? 0;
  const commissionCash = commission?.commissionCash ?? 0;
  return (price * commissionRate) + commissionCash;
}

// Price is the price after discount
export function recipeCommissionReceived(price: number, commission: any, quantity: number) {
  const commissionRate = commission?.commissionRate ?? 0;
  const commissionCash = commission?.commissionCash ?? 0;
  return ((commissionRate * price) + commissionCash) * (quantity ?? 1);
}

export function getStaffCommissionValid(userCommissions: any, productId: number, createdAt: Date) {
  // First, sort the commissions to get the highest rate
  const commissionResult = userCommissions?.userCommissions
    ?.sort((a, b) => b.commissionRate - a.commissionRate)
    ?.find((commission) => {
      const createdAtMoment = moment(createdAt);
      const startMoment = moment(commission.start);
      const endMoment = commission.end ? moment(commission.end) : null;

      return commission.productId === productId
        && createdAtMoment.isSameOrAfter(startMoment)
        && (!endMoment || createdAtMoment.isBefore(endMoment));
    });

  return commissionResult;
}

// Define a type for the structure of the user commissions
export type UserMatchCommission = {
  category: {
    name: string;
  };
  categoryId: number;
  userId: number;
};

// Define a type for the user commissions response that includes the title and filtered commissions
export type UserHaveCommissions = {
  userId: number;
  titleName?: string; // Optional field
  titleId?: number; // Optional field
  userCommissions: Array<{
    id: number;
    titleId: number;
    productId: number;
    commissionRate: number;
    commissionCash: number;
    start: Date;
    end?: Date; // Optional field
  }>;
};

export function formatTimestampToDate(timestamp: Date, type: string = 'calendar') {
  const vietnamTime = moment(timestamp).tz('Asia/Ho_Chi_Minh');
  if (type === 'calendar') {
    return vietnamTime.format('DD/MM/YYYY');
  }

  return vietnamTime.format('HH:mm');
}
