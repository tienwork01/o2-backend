/*
  Warnings:

  - Added the required column `event_type` to the `event_tracker_service_problem_events` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "event_tracker_service_problem_events" ADD COLUMN     "event_type" TEXT;
