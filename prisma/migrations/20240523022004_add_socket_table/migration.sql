-- DropIndex
DROP INDEX "clinic_service_visit_movements_platform_id_visit_id_queue_i_key";

-- CreateTable
CREATE TABLE "clinic_service_socket_connections" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "socket_id" TEXT NOT NULL,
    "staff_id" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_service_socket_connections_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "clinic_service_socket_connections_platform_id_socket_id_sta_key" ON "clinic_service_socket_connections"("platform_id", "socket_id", "staff_id");
