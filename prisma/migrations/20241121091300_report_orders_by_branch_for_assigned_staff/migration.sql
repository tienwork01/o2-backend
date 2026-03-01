-- AlterEnum
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_ORDERS_BY_BRANCH_FOR_ASSIGNED_STAFF_REPORT';

-- CreateTable
CREATE TABLE "report_service_orders_by_branch_for_assigned_staffs" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "branch_name" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "order_count" INTEGER NOT NULL DEFAULT 0,
    "assigned_staff_id" INTEGER NOT NULL,
    "assigned_staff_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_service_orders_by_branch_for_assigned_staffs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "report_service_orders_by_branch_for_assigned_staffs_platfor_key" ON "report_service_orders_by_branch_for_assigned_staffs"("platform_id", "branch_id", "date", "assigned_staff_id");
