// src/domain/treasury/vaults.service.ts
import { prisma } from "../../core/db/prismaClient";

interface ListMerchantVaultsParams {
  merchantId: string;
  assetCode?: string;
  type?: string; // operational, treasury, risk ...
  limit?: number;
}

/**
 * Belirli bir merchant için kasaları (Vault) listeler.
 *
 * Prisma model:
 *  model Vault {
 *    id            String   @id @default(cuid())
 *    merchantId    String
 *    assetCode     String
 *    type          String   // operational, treasury, risk ...
 *    balanceAtomic BigInt
 *    ...
 *  }
 */
export async function listMerchantVaults(
  params: ListMerchantVaultsParams,
) {
  const { merchantId, assetCode, type, limit = 50 } = params;

  const safeLimit = Math.min(Math.max(limit || 50, 1), 100);

  const where: Record<string, unknown> = {
    merchantId,
  };

  if (assetCode) {
    where.assetCode = assetCode;
  }

  if (type) {
    where.type = type;
  }

  const [items, total] = await Promise.all([
    prisma.vault.findMany({
      where,
      orderBy: { createdAt: "asc" },
      take: safeLimit,
      include: {
        asset: true, // UI tarafında isim/symbol gösterebilmek için
      },
    }),
    prisma.vault.count({ where }),
  ]);

  return { items, total };
}

/**
 * Belirli bir merchant'a ait tekil vault kaydını getirir.
 */
export async function getMerchantVaultById(
  merchantId: string,
  vaultId: string,
) {
  return prisma.vault.findFirst({
    where: {
      id: vaultId,
      merchantId,
    },
    include: {
      asset: true,
    },
  });
}
