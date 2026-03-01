-- CreateEnum
CREATE TYPE "VIPPurchaseType" AS ENUM ('FIRST', 'REPEATE');

-- CreateEnum
CREATE TYPE "AssignedRole" AS ENUM ('MANAGER', 'VIP_CONSULTANT');

-- CreateTable
CREATE TABLE "report_service_vip_service_type_commissions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "service_type_id" INTEGER NOT NULL,
    "report_id" INTEGER NOT NULL,
    "commission_amount" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_vip_service_type_commissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_vip_purchase_groups" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "type" "VIPPurchaseType" NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "order_id" INTEGER NOT NULL,
    "order_code" TEXT NOT NULL,
    "payment_date" TIMESTAMP(3) NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "branch_name" TEXT NOT NULL,
    "bonus_amount" BIGINT NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_vip_purchase_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_assigned_staffs" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "purchase_group_id" INTEGER NOT NULL,
    "staff_id" INTEGER NOT NULL,
    "staff_name" TEXT NOT NULL,
    "title_id" INTEGER NOT NULL,
    "title_name" TEXT NOT NULL,
    "role" "AssignedRole" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_assigned_staffs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_service_vip_service_commission_detail" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "purchase_group_id" INTEGER NOT NULL,
    "commission_amount" INTEGER NOT NULL,
    "service_type_id" INTEGER NOT NULL,
    "rewarded" BOOLEAN NOT NULL DEFAULT false,
    "date_of_service" TIMESTAMP(3),
    "service_id" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_vip_service_commission_detail_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "report_service_vip_service_type_commissions" ADD CONSTRAINT "report_service_vip_service_type_commissions_service_type__fkey" FOREIGN KEY ("service_type_id") REFERENCES "report_service_vip_service_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_service_vip_service_type_commissions" ADD CONSTRAINT "report_service_vip_service_type_commissions_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "report_service_report_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_service_assigned_staffs" ADD CONSTRAINT "report_service_assigned_staffs_purchase_group_id_fkey" FOREIGN KEY ("purchase_group_id") REFERENCES "report_service_vip_purchase_groups"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_service_vip_service_commission_detail" ADD CONSTRAINT "report_service_vip_service_commission_detail_purchase_grou_fkey" FOREIGN KEY ("purchase_group_id") REFERENCES "report_service_vip_purchase_groups"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_service_vip_service_commission_detail" ADD CONSTRAINT "report_service_vip_service_commission_detail_service_type__fkey" FOREIGN KEY ("service_type_id") REFERENCES "report_service_vip_service_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RenameIndex
-- ALTER INDEX "report_service_revenue_entries_platform_id_report_service_r_key" RENAME TO "report_service_revenue_entries_platform_id_report_id_paymen_key";
