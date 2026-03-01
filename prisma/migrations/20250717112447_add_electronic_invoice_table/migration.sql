/*
  Warnings:

  - A unique constraint covering the columns `[old_id]` on the table `customer_service_customers` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[form_id,reference_code]` on the table `form_service_form_responses` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "ElectronicInvoiceVerifiedStatus" AS ENUM ('PENDING', 'VERIFIED');

-- CreateEnum
CREATE TYPE "QueueJobStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PermissionNameType" ADD VALUE 'BFF_GET_ELECTRONIC_INVOICES';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_ALL_ELECTRONIC_INVOICES';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_ELECTRONIC_INVOICES';
ALTER TYPE "PermissionNameType" ADD VALUE 'GET_ELECTRONIC_INVOICE';
ALTER TYPE "PermissionNameType" ADD VALUE 'EXPORT_ELECTRONIC_INVOICES';
ALTER TYPE "PermissionNameType" ADD VALUE 'SEND_ELECTRONIC_INVOICE';
ALTER TYPE "PermissionNameType" ADD VALUE 'VERIFY_ELECTRONIC_INVOICE';

-- CreateTable
CREATE TABLE "order_service_queue_jobs" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "order_id" INTEGER NOT NULL,
    "payload" JSONB,
    "status" "QueueJobStatus" NOT NULL DEFAULT 'PENDING',
    "run_at" TIMESTAMP(3) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_service_queue_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_service_electronic_invoices" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "entity_state" INTEGER,
    "misa_entity_state" INTEGER,
    "ref_id" TEXT,
    "ref_type" INTEGER,
    "organization_unit_id" TEXT,
    "source_type" INTEGER,
    "inv_template_no" TEXT,
    "invoice_type" INTEGER,
    "inv_series" TEXT,
    "inv_date" TIMESTAMP(3),
    "inv_type_code" TEXT,
    "inv_no" TEXT,
    "inv_template_no_series" TEXT,
    "publish_status" INTEGER,
    "account_object_name" TEXT,
    "account_object_tax_code" TEXT,
    "account_object_address" TEXT,
    "account_object_id" TEXT,
    "account_object_code" TEXT,
    "account_object_bank_account" TEXT,
    "account_object_bank_name" TEXT,
    "contact_name" TEXT,
    "receiver_name" TEXT,
    "receiver_mobile" TEXT,
    "receiver_email" TEXT,
    "send_invoice_status" INTEGER,
    "send_number" INTEGER,
    "is_invoice_receipted" BOOLEAN,
    "payment_method" TEXT,
    "currency_code" TEXT,
    "currency_id" TEXT,
    "exchange_rate" DOUBLE PRECISION,
    "exchange_rate_operation" DOUBLE PRECISION,
    "is_more_vat_rate" BOOLEAN,
    "vat_rate" INTEGER,
    "total_sale_amount_oc" DOUBLE PRECISION,
    "total_vat_amount_oc" DOUBLE PRECISION,
    "total_discount_amount_oc" DOUBLE PRECISION,
    "type_discount" INTEGER,
    "discount_rate" DOUBLE PRECISION,
    "total_amount_oc" DOUBLE PRECISION,
    "total_sale_amount" INTEGER,
    "total_amount_without_vat" INTEGER,
    "total_vat_amount" INTEGER,
    "total_discount_amount" INTEGER,
    "total_amount" INTEGER,
    "total_sale_amount_other" INTEGER,
    "total_vat_amount_other" INTEGER,
    "total_amount_with_vat" INTEGER,
    "total_amount_with_vat_oc" INTEGER,
    "e_invoice_status" INTEGER,
    "org_inv_date" TIMESTAMP(3),
    "payment_expiration_date" TIMESTAMP(3),
    "payment_status" INTEGER,
    "payment_rule" INTEGER,
    "sort_order" INTEGER,
    "org_invoice_type" INTEGER,
    "is_invoice_deleted" BOOLEAN,
    "invoice_template_id" TEXT,
    "is_tax_reduction" BOOLEAN,
    "is_inherit_from_old_template" BOOLEAN,
    "custom_data" JSONB,
    "company_id" TEXT,
    "company_name" TEXT,
    "company_tax_code" TEXT,
    "deleted_reason" TEXT,
    "transaction_id" TEXT,
    "sent_times" INTEGER,
    "convert_times" INTEGER,
    "nv_date_computer" TIMESTAMP(3),
    "org_ref_id" TEXT,
    "org_inv_no" TEXT,
    "org_transaction_id" TEXT,
    "org_inv_template_no" TEXT,
    "org_inv_series" TEXT,
    "attach_file_name" TEXT,
    "attach_file_name_old" TEXT,
    "attach_file_path" TEXT,
    "change_reason" TEXT,
    "type_change_invoice" INTEGER,
    "deleted_date" TIMESTAMP(3),
    "ref_date" TIMESTAMP(3),
    "contract_code" TEXT,
    "contract_date" TIMESTAMP(3),
    "contract_owner" TEXT,
    "journal_memo" TEXT,
    "transporter_name" TEXT,
    "transport" TEXT,
    "list_from_stock_name" TEXT,
    "list_to_stock_name" TEXT,
    "transport_contract_code" TEXT,
    "delivery_type" INTEGER,
    "is_import" BOOLEAN,
    "receipt_code" TEXT,
    "business_area" INTEGER,
    "is_invoice_discount" BOOLEAN,
    "publish_date" TIMESTAMP(3),
    "edit_version" INTEGER,
    "order_id" INTEGER,
    "order_code" TEXT,
    "customer_id" INTEGER,
    "customer_name" TEXT,
    "verified_status" "ElectronicInvoiceVerifiedStatus",
    "sent_at" TIMESTAMP(3),
    "sent_by_id" INTEGER,
    "sent_by_name" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" INTEGER,
    "created_by_name" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by_id" INTEGER,
    "updated_by_name" TEXT,

    CONSTRAINT "integration_service_electronic_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_service_electronic_invoice_items" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "ref_detail_id" TEXT,
    "ref_id" TEXT,
    "inventory_item_id" TEXT,
    "inventory_item_code" TEXT,
    "inventory_item_name" TEXT,
    "inventory_item_type" INTEGER,
    "description" TEXT,
    "unit_name" TEXT,
    "quantity" DOUBLE PRECISION,
    "in_wards" DOUBLE PRECISION,
    "unit_price" DOUBLE PRECISION,
    "amount_oc" DOUBLE PRECISION,
    "amount" DOUBLE PRECISION,
    "discount_rate" DOUBLE PRECISION,
    "discount_amount_oc" DOUBLE PRECISION,
    "discount_amount" DOUBLE PRECISION,
    "vat_rate" DOUBLE PRECISION,
    "vat_amount_oc" DOUBLE PRECISION,
    "vat_amount" DOUBLE PRECISION,
    "sort_order" INTEGER,
    "is_promotion" BOOLEAN,
    "is_temp" BOOLEAN,
    "company_id" INTEGER,
    "sort_order_view" INTEGER,
    "custom_field_1_detail" TEXT,
    "custom_field_1_detail2" TEXT,
    "custom_field_1_detail3" TEXT,
    "custom_field_1_detail4" TEXT,
    "unit_after_tax" DOUBLE PRECISION,
    "amount_after_tax" DOUBLE PRECISION,
    "is_description" BOOLEAN,
    "out_wards" DOUBLE PRECISION,
    "engine_number" TEXT,
    "chassis_number" TEXT,
    "lot_no" TEXT,
    "expire_date" TIMESTAMP(3),
    "serial_number" TEXT,
    "inventory_item_no" TEXT,
    "publish_fee" TEXT,
    "custom_data" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "invoice_id" INTEGER,

    CONSTRAINT "integration_service_electronic_invoice_items_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "integration_service_electronic_invoice_items" ADD CONSTRAINT "integration_service_electronic_invoice_items_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "integration_service_electronic_invoices"("id") ON DELETE SET NULL ON UPDATE CASCADE;
