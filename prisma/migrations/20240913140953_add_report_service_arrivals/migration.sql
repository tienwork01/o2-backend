-- CreateTable
CREATE TABLE "report_service_arrivals" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "branch_name" TEXT NOT NULL,
    "sevens" INTEGER NOT NULL,
    "eights" INTEGER NOT NULL,
    "nines" INTEGER NOT NULL,
    "tens" INTEGER NOT NULL,
    "elevens" INTEGER NOT NULL,
    "twelves" INTEGER NOT NULL,
    "thirteens" INTEGER NOT NULL,
    "fourteens" INTEGER NOT NULL,
    "fifteens" INTEGER NOT NULL,
    "sixteens" INTEGER NOT NULL,
    "seventeens" INTEGER NOT NULL,
    "eighteens" INTEGER NOT NULL,
    "nineteens" INTEGER NOT NULL,
    "twenties" INTEGER NOT NULL,
    "twentyOnes" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_service_arrivals_pkey" PRIMARY KEY ("id")
);
