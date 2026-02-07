-- CreateEnum
CREATE TYPE "PolicyMode" AS ENUM ('STRICT', 'STANDARD', 'TRUSTED', 'VIP');

-- CreateTable
CREATE TABLE "MerchantPolicy" (
    "id" TEXT NOT NULL,
    "merchantId" TEXT NOT NULL,
    "policyMode" "PolicyMode" NOT NULL,
    "singleLimitAtomic" BIGINT,
    "payoutChains" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MerchantPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MerchantPolicy_merchantId_key" ON "MerchantPolicy"("merchantId");

-- AddForeignKey
ALTER TABLE "MerchantPolicy" ADD CONSTRAINT "MerchantPolicy_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
