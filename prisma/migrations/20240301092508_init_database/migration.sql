-- CreateEnum
CREATE TYPE "PermissionNameType" AS ENUM ('GET_USER', 'GET_USERS', 'CREATE_USER', 'UPDATE_USER', 'DELETE_USER', 'EXPORT_USERS', 'GET_ROLE', 'GET_ROLES', 'CREATE_ROLE', 'UPDATE_ROLE', 'DELETE_ROLE', 'GET_CUSTOMERS', 'CREATE_CUSTOMER', 'UPDATE_CUSTOMER', 'EXPORT_CUSTOMERS', 'CREATE_CUSTOMER_GROUP', 'UPDATE_CUSTOMER_GROUP', 'CREATE_CUSTOMER_NOTE', 'UPDATE_CUSTOMER_NOTE', 'CREATE_CUSTOMER_TIER', 'UPDATE_CUSTOMER_TIER', 'GET_PERMISSIONS', 'CREATE_CATEGORY', 'GET_CATEGORIES', 'GET_CATEGORY', 'UPDATE_CATEGORY', 'GET_PLATFORM', 'UPDATE_PLATFORM', 'GET_WORK_SCHEDULES', 'TOGGLE_WORK_SCHEDULE', 'GET_WORK_SHIFTS', 'CREATE_WORK_SHIFT', 'UPDATE_WORK_SHIFT');

-- CreateEnum
CREATE TYPE "CategoryType" AS ENUM ('branch', 'warehouse', 'department', 'title', 'product_service', 'payment_method', 'customer_group', 'unit_of_measurement');

-- CreateTable
CREATE TABLE "auth_service_users" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "code" TEXT,
    "phone" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "legal_name" TEXT,
    "email" TEXT,
    "avatar_url" TEXT,
    "password" TEXT NOT NULL,
    "otp" INTEGER,
    "otp_expired_at" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_service_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_service_refresh_tokens" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "value" TEXT NOT NULL,
    "user_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_service_refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_service_roles" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_service_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_service_permissions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" "PermissionNameType" NOT NULL,
    "description" TEXT,
    "code" TEXT NOT NULL,
    "screen" VARCHAR(255),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_service_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_service_users_roles" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "role_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_service_users_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_service_roles_permissions" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "role_id" INTEGER NOT NULL,
    "permission_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_service_roles_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_service_categories" (
    "id" INTEGER NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT,
    "color" TEXT,
    "category_type" "CategoryType" NOT NULL,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_services_users_categories" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "category_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_services_users_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "category_service_categories" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT,
    "color" TEXT,
    "category_type" "CategoryType" NOT NULL,
    "metadata" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "category_service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_service_categories" (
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

    CONSTRAINT "customer_service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_service_customers" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "avatar_url" TEXT,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "group_id" INTEGER NOT NULL,
    "tier_id" INTEGER NOT NULL,
    "student_due_date" TIMESTAMP(3),
    "sex" TEXT,
    "birth" TIMESTAMP(3),
    "province" TEXT,
    "district" TEXT,
    "ward" TEXT,
    "address" TEXT,
    "app_password" TEXT,
    "accumulated_point" INTEGER NOT NULL DEFAULT 0,
    "loyalty_point" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "otp" INTEGER,
    "otp_expired_at" TIMESTAMP(3),

    CONSTRAINT "customer_service_customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_service_tiers" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "min_accumulated_point" INTEGER NOT NULL,
    "max_accumulated_point" INTEGER NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "end_date" TIMESTAMP(3) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_service_tiers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_service_notes" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_title_id" INTEGER NOT NULL,
    "received_title_id" INTEGER NOT NULL,
    "note" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_service_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_service_platforms" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "logo_url" TEXT NOT NULL,
    "brand_name" TEXT NOT NULL,
    "tax_code" VARCHAR(255) NOT NULL,
    "address" TEXT NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "phone" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_service_platforms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schedule_service_categories" (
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

    CONSTRAINT "schedule_service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schedule_service_shifts" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "start" TIME NOT NULL,
    "end" TIME NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schedule_service_shifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schedule_service_schedules" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "title_id" INTEGER NOT NULL,
    "staff_id" INTEGER NOT NULL,
    "username" VARCHAR(20) NOT NULL,
    "avatar_url" TEXT NOT NULL DEFAULT '',
    "phone" VARCHAR(15) NOT NULL,
    "date" DATE NOT NULL,
    "shift_id" SMALLINT NOT NULL,
    "is_bookable" BOOLEAN NOT NULL DEFAULT false,
    "number_customers" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schedule_service_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "auth_service_users_platform_id_phone_key" ON "auth_service_users"("platform_id", "phone");

-- CreateIndex
CREATE UNIQUE INDEX "auth_service_permissions_code_key" ON "auth_service_permissions"("code");

-- CreateIndex
CREATE UNIQUE INDEX "auth_service_users_roles_user_id_role_id_key" ON "auth_service_users_roles"("user_id", "role_id");

-- CreateIndex
CREATE UNIQUE INDEX "auth_service_roles_permissions_role_id_permission_id_key" ON "auth_service_roles_permissions"("role_id", "permission_id");

-- CreateIndex
CREATE UNIQUE INDEX "auth_services_users_categories_user_id_category_id_key" ON "auth_services_users_categories"("user_id", "category_id");

-- CreateIndex
CREATE UNIQUE INDEX "category_service_categories_platform_id_name_category_type_key" ON "category_service_categories"("platform_id", "name", "category_type");

-- CreateIndex
CREATE UNIQUE INDEX "customer_service_customers_platform_id_phone_key" ON "customer_service_customers"("platform_id", "phone");

-- CreateIndex
CREATE UNIQUE INDEX "customer_service_tiers_platform_id_name_key" ON "customer_service_tiers"("platform_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "schedule_service_shifts_platform_id_start_end_key" ON "schedule_service_shifts"("platform_id", "start", "end");

-- CreateIndex
CREATE UNIQUE INDEX "schedule_service_schedules_platform_id_branch_id_title_id_s_key" ON "schedule_service_schedules"("platform_id", "branch_id", "title_id", "staff_id", "date", "shift_id");

-- AddForeignKey
ALTER TABLE "auth_service_refresh_tokens" ADD CONSTRAINT "auth_service_refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth_service_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_service_users_roles" ADD CONSTRAINT "auth_service_users_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth_service_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_service_users_roles" ADD CONSTRAINT "auth_service_users_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "auth_service_roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_service_roles_permissions" ADD CONSTRAINT "auth_service_roles_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "auth_service_roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_service_roles_permissions" ADD CONSTRAINT "auth_service_roles_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "auth_service_permissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_services_users_categories" ADD CONSTRAINT "auth_services_users_categories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth_service_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_services_users_categories" ADD CONSTRAINT "auth_services_users_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "auth_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_service_customers" ADD CONSTRAINT "customer_service_customers_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "customer_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_service_customers" ADD CONSTRAINT "customer_service_customers_tier_id_fkey" FOREIGN KEY ("tier_id") REFERENCES "customer_service_tiers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_service_notes" ADD CONSTRAINT "customer_service_notes_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customer_service_customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_service_notes" ADD CONSTRAINT "customer_service_notes_creator_title_id_fkey" FOREIGN KEY ("creator_title_id") REFERENCES "customer_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_service_notes" ADD CONSTRAINT "customer_service_notes_received_title_id_fkey" FOREIGN KEY ("received_title_id") REFERENCES "customer_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_service_schedules" ADD CONSTRAINT "schedule_service_schedules_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "schedule_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_service_schedules" ADD CONSTRAINT "schedule_service_schedules_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "schedule_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_service_schedules" ADD CONSTRAINT "schedule_service_schedules_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "schedule_service_shifts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
