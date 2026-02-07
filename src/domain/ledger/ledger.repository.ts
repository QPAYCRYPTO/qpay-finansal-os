// src/domain/ledger/ledger.repository.ts

import type { Prisma } from "@prisma/client";
import { prisma } from "../../core/db/prismaClient";
import type { LedgerListOptions, LedgerListResult } from "./ledger.types";

/**
 * Merchant bazlı ledger kayıtlarını döner.
 * Filtreler tamamen opsiyonel:
 *  - paymentId
 *  - vaultId
 *  - assetCode
 *  - txType
 *  - account
 *  - side
 *  - createdFrom / createdTo (Date aralığı)
 *  - limit (default 50, max 100)
 */
export async function findMerchantLedgerEntries(
  options: LedgerListOptions,
): Promise<LedgerListResult> {
  const {
    merchantId,
    paymentId,
    vaultId,
    assetCode,
    txType,
    account,
    side,
    createdFrom,
    createdTo,
    limit,
  } = options;

  const take = Math.min(Math.max(limit ?? 50, 1), 100);

  const where: Prisma.LedgerEntryWhereInput = {
    merchantId,
  };

  if (paymentId) {
    where.paymentId = paymentId;
  }

  if (vaultId) {
    where.vaultId = vaultId;
  }

  if (assetCode) {
    where.assetCode = assetCode;
  }

  if (txType) {
    where.txType = txType;
  }

  if (account) {
    where.account = account;
  }

  if (side) {
    where.side = side;
  }

  if (createdFrom || createdTo) {
    where.createdAt = {};
    if (createdFrom) {
      where.createdAt.gte = createdFrom;
    }
    if (createdTo) {
      where.createdAt.lte = createdTo;
    }
  }

  const [items, total] = await Promise.all([
    prisma.ledgerEntry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take,
      include: {
        asset: true,
        payment: true,
        vault: true,
      },
    }),
    prisma.ledgerEntry.count({ where }),
  ]);

  return { items, total };
}
