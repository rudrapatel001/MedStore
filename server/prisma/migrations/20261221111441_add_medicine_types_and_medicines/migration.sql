-- AlterTable
ALTER TABLE "Store" ADD COLUMN     "defaultTypesSeeded" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "expiryAlertDays" SET DEFAULT 30;

-- CreateTable
CREATE TABLE "MedicineType" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MedicineType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Medicine" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "agencyName" TEXT NOT NULL,
    "batchNumber" TEXT,
    "expiryDate" TIMESTAMP(3) NOT NULL,
    "purchasePrice" DECIMAL(10,2) NOT NULL,
    "mrp" DECIMAL(10,2) NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,
    "typeId" TEXT,
    "storeId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Medicine_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MedicineType_storeId_name_key" ON "MedicineType"("storeId", "name");

-- CreateIndex
CREATE INDEX "Medicine_storeId_name_idx" ON "Medicine"("storeId", "name");

-- CreateIndex
CREATE INDEX "Medicine_storeId_expiryDate_idx" ON "Medicine"("storeId", "expiryDate");

-- AddForeignKey
ALTER TABLE "MedicineType" ADD CONSTRAINT "MedicineType_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Medicine" ADD CONSTRAINT "Medicine_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "MedicineType"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Medicine" ADD CONSTRAINT "Medicine_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
