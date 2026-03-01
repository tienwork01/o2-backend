-- CreateEnum
CREATE TYPE "PromotionType" AS ENUM ('ORDER', 'PRODUCT_QUANTITY', 'DISCOUNT_VOUCHER', 'GIFT');

-- CreateEnum
CREATE TYPE "PromotionStatus" AS ENUM ('PENDING', 'DRAFT', 'ACTIVE', 'CANCELED', 'DONE');

-- CreateTable
CREATE TABLE "promotion_service_categories" (
    "id" INTEGER NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT,
    "color" VARCHAR(100),
    "category_type" "CategoryType" NOT NULL,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "promotion_service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotion_service_promotions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "code" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "budget" INTEGER NOT NULL DEFAULT 0,
    "spent_amount" INTEGER NOT NULL DEFAULT 0,
    "start_date" TIMESTAMP(3),
    "end_date" TIMESTAMP(3),
    "promotionType" "PromotionType" NOT NULL,
    "promotionStatus" "PromotionStatus" NOT NULL DEFAULT 'PENDING',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promotion_service_promotions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotion_service_vouchers" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "promotion_id" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "min_amount" INTEGER,
    "max_amount" INTEGER,
    "discount_amount" INTEGER,
    "discount_rate" DECIMAL(3,2),
    "max_discount_amount" INTEGER,
    "product_id" INTEGER,
    "product_name" TEXT,
    "sku" TEXT,
    "min_quantity" INTEGER,
    "max_quantity" INTEGER,
    "usage_limit" INTEGER,
    "used_count" INTEGER,
    "issue_start" TIMESTAMP(3),
    "issue_end" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promotion_service_vouchers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotion_service_voucher_gifts" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "voucher_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "product_name" TEXT NOT NULL,
    "sku" TEXT,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "promotion_service_voucher_gifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotion_service_branch_conditions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "promotion_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promotion_service_branch_conditions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotion_service_customer_id_conditions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "promotion_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promotion_service_customer_id_conditions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotion_service_customer_group_conditions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "promotion_id" INTEGER NOT NULL,
    "customer_group_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promotion_service_customer_group_conditions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotion_service_customer_tier_conditions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "promotion_id" INTEGER NOT NULL,
    "customer_tier_id" INTEGER NOT NULL,
    "customer_tier_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promotion_service_customer_tier_conditions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotion_service_product_id_conditions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "promotion_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "product_name" TEXT NOT NULL,
    "sku" TEXT,
    "min" INTEGER,
    "max" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promotion_service_product_id_conditions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotion_service_product_brand_conditions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "promotion_id" INTEGER NOT NULL,
    "brand_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "promotion_service_product_brand_conditions_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "promotion_service_vouchers" ADD CONSTRAINT "promotion_service_vouchers_promotion_id_fkey" FOREIGN KEY ("promotion_id") REFERENCES "promotion_service_promotions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_service_voucher_gifts" ADD CONSTRAINT "promotion_service_voucher_gifts_voucher_id_fkey" FOREIGN KEY ("voucher_id") REFERENCES "promotion_service_vouchers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_service_branch_conditions" ADD CONSTRAINT "promotion_service_branch_conditions_promotion_id_fkey" FOREIGN KEY ("promotion_id") REFERENCES "promotion_service_promotions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_service_branch_conditions" ADD CONSTRAINT "promotion_service_branch_conditions_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "promotion_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_service_customer_id_conditions" ADD CONSTRAINT "promotion_service_customer_id_conditions_promotion_id_fkey" FOREIGN KEY ("promotion_id") REFERENCES "promotion_service_promotions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_service_customer_group_conditions" ADD CONSTRAINT "promotion_service_customer_group_conditions_promotion_id_fkey" FOREIGN KEY ("promotion_id") REFERENCES "promotion_service_promotions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_service_customer_group_conditions" ADD CONSTRAINT "promotion_service_customer_group_conditions_customer_group_fkey" FOREIGN KEY ("customer_group_id") REFERENCES "promotion_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_service_customer_tier_conditions" ADD CONSTRAINT "promotion_service_customer_tier_conditions_promotion_id_fkey" FOREIGN KEY ("promotion_id") REFERENCES "promotion_service_promotions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_service_product_id_conditions" ADD CONSTRAINT "promotion_service_product_id_conditions_promotion_id_fkey" FOREIGN KEY ("promotion_id") REFERENCES "promotion_service_promotions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_service_product_brand_conditions" ADD CONSTRAINT "promotion_service_product_brand_conditions_promotion_id_fkey" FOREIGN KEY ("promotion_id") REFERENCES "promotion_service_promotions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_service_product_brand_conditions" ADD CONSTRAINT "promotion_service_product_brand_conditions_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "promotion_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
