-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_VISITS';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_VISIT';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_VISIT';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_QUEUE_TYPES';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_QUEUES';

-- CreateTable
CREATE TABLE "clinic_service_categories" (
    "id" INTEGER NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT,
    "color" VARCHAR(20),
    "category_type" "CategoryType" NOT NULL,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_service_queue_types" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "index" INTEGER NOT NULL,
    "show_product_service" BOOLEAN NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_queue_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_service_queues" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "index" INTEGER NOT NULL,
    "type_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_queues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_service_queue_staffs" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "queue_id" INTEGER NOT NULL,
    "staff_id" INTEGER NOT NULL,
    "staff_name" TEXT NOT NULL,
    "staff_phone" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_queue_staffs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_service_visits" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "product_service_id" INTEGER,
    "reference_code" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_visits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_service_requested_staffs" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "visit_id" INTEGER NOT NULL,
    "staff_id" INTEGER NOT NULL,
    "staff_name" TEXT NOT NULL,
    "staff_phone" TEXT NOT NULL,
    "staff_title_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_requested_staffs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_service_visit_movements" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "visit_id" INTEGER NOT NULL,
    "queue_id" INTEGER NOT NULL,
    "served_staff_id" INTEGER,
    "served_staff_name" TEXT,
    "served_staff_phone" TEXT,
    "is_hidden" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_visit_movements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "clinic_service_requested_staffs_platform_id_visit_id_staff__key" ON "clinic_service_requested_staffs"("platform_id", "visit_id", "staff_id");

-- CreateIndex
CREATE UNIQUE INDEX "clinic_service_visit_movements_platform_id_visit_id_queue_i_key" ON "clinic_service_visit_movements"("platform_id", "visit_id", "queue_id");

-- AddForeignKey
ALTER TABLE "clinic_service_queues" ADD CONSTRAINT "clinic_service_queues_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "clinic_service_queue_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_queues" ADD CONSTRAINT "clinic_service_queues_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "clinic_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_queue_staffs" ADD CONSTRAINT "clinic_service_queue_staffs_queue_id_fkey" FOREIGN KEY ("queue_id") REFERENCES "clinic_service_queues"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_visits" ADD CONSTRAINT "clinic_service_visits_product_service_id_fkey" FOREIGN KEY ("product_service_id") REFERENCES "clinic_service_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_requested_staffs" ADD CONSTRAINT "clinic_service_requested_staffs_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "clinic_service_visits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_requested_staffs" ADD CONSTRAINT "clinic_service_requested_staffs_staff_title_id_fkey" FOREIGN KEY ("staff_title_id") REFERENCES "clinic_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_visit_movements" ADD CONSTRAINT "clinic_service_visit_movements_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "clinic_service_visits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_service_visit_movements" ADD CONSTRAINT "clinic_service_visit_movements_queue_id_fkey" FOREIGN KEY ("queue_id") REFERENCES "clinic_service_queues"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
