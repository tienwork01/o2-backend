-- CreateEnum
CREATE TYPE "CustomerLoyaltyPointTransactionType" AS ENUM ('earning', 'consumption', 'refund_earning', 'refund_consumption');

-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_CUSTOMER_LOYALTY_POINT_TRANSACTIONS';

-- CreateTable
CREATE TABLE "customer_service_loyalty_point_transactions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "tier_id" INTEGER NOT NULL,
    "order_id" INTEGER NOT NULL,
    "order_code" TEXT NOT NULL,
    "type" "CustomerLoyaltyPointTransactionType" NOT NULL,
    "accumulated_point" INTEGER NOT NULL,
    "loyalty_point" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_service_loyalty_point_transactions_pkey" PRIMARY KEY ("id")
);
