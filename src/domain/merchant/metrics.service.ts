// src/domain/merchant/metrics.service.ts
import { prisma } from "../../core/db/prismaClient";

/**
 * Faz-3 Merchant Dashboard metrik servisi
 *
 * Not:
 *  - Şimdilik sadece Payment tablosu üzerinden metrik topluyoruz.
 *  - İleride Ledger / Vault / Refund gibi domain'lerle genişletilebilir.
 */

export interface MerchantDashboardMetricsInput {
  merchantId: string;
}

export interface MerchantDashboardMetrics {
  merchantId: string;
  now: Date;
  volume24hAtomic: bigint;
  payments7dCount: number;
  statusBreakdown: Array<{
    status: string;
    count: number;
  }>;
}

export async function getMerchantDashboardMetrics(
  params: MerchantDashboardMetricsInput,
): Promise<MerchantDashboardMetrics> {
  const { merchantId } = params;

  const now = new Date();
  const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  // 24 saatlik hacim (confirmed + settled)
  const volume24hAgg = await prisma.payment.aggregate({
    where: {
      merchantId,
      createdAt: {
        gte: last24h,
      },
      status: {
        in: ["confirmed", "settled"],
      },
    },
    _sum: {
      amountAtomic: true,
    },
  });

  const volume24hAtomic =
    volume24hAgg._sum.amountAtomic ?? BigInt(0);

  // Son 7 gün toplam payment sayısı
  const payments7dCount = await prisma.payment.count({
    where: {
      merchantId,
      createdAt: {
        gte: last7d,
      },
    },
  });

  // Status breakdown
  const statusGroups = await prisma.payment.groupBy({
    by: ["status"],
    where: {
      merchantId,
    },
    _count: {
      _all: true,
    },
  });

  const statusBreakdown = statusGroups.map((row) => ({
    status: row.status,
    count: row._count._all,
  }));

  return {
    merchantId,
    now,
    volume24hAtomic,
    payments7dCount,
    statusBreakdown,
  };
}
