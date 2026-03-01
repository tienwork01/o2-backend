-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'GET_APPOINTMENTS';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_APPOINTMENT';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_APPOINTMENT';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_APPOINTMENT';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_APPOINTMENT_SETTINGS';
ALTER TYPE "PermissionNameType" ADD VALUE 'CREATE_APPOINTMENT_SETTING';
ALTER TYPE "PermissionNameType" ADD VALUE 'UPDATE_APPOINTMENT_SETTING';

-- CreateTable
CREATE TABLE "schedule_service_appointment_status" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" VARCHAR(32) NOT NULL,
    "color" VARCHAR(10) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schedule_service_appointment_status_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schedule_service_appointment_participants" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "appointment_id" INTEGER NOT NULL,
    "title_id" INTEGER NOT NULL,
    "staff_id" INTEGER NOT NULL,
    "staff_name" VARCHAR(32) NOT NULL,
    "staff_phone" VARCHAR(15) NOT NULL,
    "staff_avatar_url" TEXT NOT NULL DEFAULT '',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schedule_service_appointment_participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schedule_service_settings" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "title_id" INTEGER NOT NULL,
    "max_number_of_customers" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schedule_service_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schedule_service_appointments" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_phone" VARCHAR NOT NULL,
    "customer_name" VARCHAR(32) NOT NULL,
    "customer_avatar_url" TEXT NOT NULL DEFAULT '',
    "branch_id" INTEGER NOT NULL,
    "product_service_id" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "shift_id" SMALLINT NOT NULL,
    "reference_id" INTEGER NOT NULL DEFAULT 0,
    "status_id" INTEGER NOT NULL,
    "creator_id" SMALLINT NOT NULL,
    "creator_name" VARCHAR(32) NOT NULL,
    "creator_phone" VARCHAR(15) NOT NULL,
    "creator_avatar_url" TEXT NOT NULL DEFAULT '',
    "appointment_index" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schedule_service_appointments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "schedule_service_appointment_status_platform_id_name_key" ON "schedule_service_appointment_status"("platform_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "schedule_service_appointment_participants_platform_id_appoi_key" ON "schedule_service_appointment_participants"("platform_id", "appointment_id", "title_id", "staff_id");

-- CreateIndex
CREATE UNIQUE INDEX "schedule_service_settings_platform_id_title_id_key" ON "schedule_service_settings"("platform_id", "title_id");

-- CreateIndex
CREATE UNIQUE INDEX "schedule_service_appointments_platform_id_customer_id_branc_key" ON "schedule_service_appointments"("platform_id", "customer_id", "branch_id", "product_service_id", "date", "shift_id");

-- AddForeignKey
ALTER TABLE "schedule_service_appointment_participants" ADD CONSTRAINT "schedule_service_appointment_participants_appointment_id_fkey" FOREIGN KEY ("appointment_id") REFERENCES "schedule_service_appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_service_appointments" ADD CONSTRAINT "schedule_service_appointments_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "schedule_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_service_appointments" ADD CONSTRAINT "schedule_service_appointments_product_service_id_fkey" FOREIGN KEY ("product_service_id") REFERENCES "schedule_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_service_appointments" ADD CONSTRAINT "schedule_service_appointments_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "schedule_service_shifts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_service_appointments" ADD CONSTRAINT "schedule_service_appointments_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "schedule_service_appointment_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
