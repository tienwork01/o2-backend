-- CreateEnum
CREATE TYPE "ProblemEventStatus" AS ENUM ('UNRESOLVED', 'RESOLVED');

-- CreateEnum
CREATE TYPE "EventObjectType" AS ENUM ('PRODUCT', 'ORDER');

-- CreateTable
CREATE TABLE "event_tracker_service_problem_events" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL DEFAULT 0,
    "event_object_key" TEXT NOT NULL,
    "event_object_type" "EventObjectType" NOT NULL DEFAULT 'ORDER',
    "status" "ProblemEventStatus" NOT NULL DEFAULT 'UNRESOLVED',
    "message" TEXT NOT NULL,
    "from_service" VARCHAR(125) NOT NULL,
    "trace_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_tracker_service_problem_events_pkey" PRIMARY KEY ("id")
);
