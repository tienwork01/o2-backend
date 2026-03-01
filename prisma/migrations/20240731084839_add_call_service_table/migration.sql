-- CreateEnum
CREATE TYPE "CallStatus" AS ENUM ('SUCCESS', 'FAILED', 'PENDING');

-- CreateEnum
CREATE TYPE "CallType" AS ENUM ('INCOMING', 'OUTGOING');

-- CreateEnum
CREATE TYPE "CreatorType" AS ENUM ('SYSTEM', 'STAFF');

-- CreateTable
CREATE TABLE "call_service_categories" (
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

    CONSTRAINT "call_service_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "call_service_call_results" (
    "id" INTEGER NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "color" VARCHAR(20),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "call_service_call_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "call_service_assigned_titles" (
    "id" INTEGER NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "title_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "call_service_assigned_titles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "call_service_call_tasks" (
    "id" INTEGER NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "customer_id" INTEGER NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_phone" TEXT NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "pic_id" INTEGER NOT NULL,
    "pic_name" TEXT NOT NULL,
    "deadline" TIMESTAMP(3) NOT NULL,
    "creator_type" "CreatorType" NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "call_service_call_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "call_service_call_logs" (
    "id" INTEGER NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "type" "CallType" NOT NULL,
    "task_id" INTEGER NOT NULL,
    "caller_id" INTEGER NOT NULL,
    "caller_name" TEXT NOT NULL,
    "caller_phone" TEXT NOT NULL,
    "receiver_id" INTEGER NOT NULL,
    "receiver_name" TEXT NOT NULL,
    "receiver_phone" TEXT NOT NULL,
    "creator_id" INTEGER NOT NULL,
    "creator_name" TEXT NOT NULL,
    "record" TEXT NOT NULL,
    "result_id" TEXT NOT NULL,
    "status" "CallStatus" NOT NULL DEFAULT 'SUCCESS',
    "note" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "call_service_call_logs_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "call_service_assigned_titles" ADD CONSTRAINT "call_service_assigned_titles_title_id_fkey" FOREIGN KEY ("title_id") REFERENCES "call_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "call_service_call_tasks" ADD CONSTRAINT "call_service_call_tasks_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "call_service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "call_service_call_logs" ADD CONSTRAINT "call_service_call_logs_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "call_service_call_tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
