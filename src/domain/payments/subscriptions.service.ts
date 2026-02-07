// src/domain/payments/subscriptions.service.ts

import { prisma } from "../../core/db/prismaClient";

/**
 * Subscriptions listesi için basit filtreler
 */
export type SubscriptionListFilters = {
  status?: string;
  limit?: number;
};

/**
 * Merchant için subscription listesi
 *
 * Faz-3:
 *  - Customer + Plan ilişkilerini include ediyoruz
 *  - Controller bu veriyi direkt API'ye dökebilir
 */
export async function listSubscriptionsForMerchant(
  merchantId: string,
  filters: SubscriptionListFilters = {},
) {
  const { status, limit } = filters;

  const where: Record<string, unknown> = {
    merchantId,
  };

  if (status) {
    where.status = status;
  }

  const parsedLimit = Number.parseInt(String(limit ?? "50"), 10);
  const take = Math.min(
    Math.max(Number.isFinite(parsedLimit) ? parsedLimit : 50, 1),
    100,
  );

  const [items, total] = await Promise.all([
    prisma.subscription.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take,
      include: {
        customer: true,
        plan: {
          include: {
            asset: true, // assetCode/decimals vs. faz-4 için hazır
          },
        },
      },
    }),
    prisma.subscription.count({ where }),
  ]);

  return { items, total };
}

/* ------------------------------------------------------------------ */
/*  SUBSCRIPTION DETAIL + LTV                                         */
/* ------------------------------------------------------------------ */

export type SubscriptionDetailResult = {
  subscription: any;
  customer: any | null;
  plan: any | null;
  ltv: {
    totalAtomicByAsset: Record<string, bigint>;
    paymentsCount: number;
    successfulPaymentsCount: number;
    firstPaymentAt: Date | null;
    lastPaymentAt: Date | null;
  };
  paymentsPreview: Array<{
    id: string;
    assetCode: string;
    amountAtomic: bigint;
    status: string;
    createdAt: Date;
  }>;
  invoicesPreview: Array<{
    id: string;
    currency: string;
    totalAtomic: bigint;
    status: string;
    createdAt: Date;
  }>;
};

/**
 * Tekil subscription detayı + customer LTV
 */
export async function getSubscriptionDetailForMerchant(
  merchantId: string,
  subscriptionId: string,
): Promise<SubscriptionDetailResult | null> {
  const subscription = await prisma.subscription.findFirst({
    where: {
      id: subscriptionId,
      merchantId,
    },
    include: {
      customer: true,
      plan: {
        include: {
          asset: true,
        },
      },
    },
  });

  if (!subscription) {
    return null;
  }

  const customer = subscription.customer;
  const plan = subscription.plan;

  // Customer yoksa LTV hesaplayamayız
  if (!customer) {
    return {
      subscription,
      customer: null,
      plan,
      ltv: {
        totalAtomicByAsset: {},
        paymentsCount: 0,
        successfulPaymentsCount: 0,
        firstPaymentAt: null,
        lastPaymentAt: null,
      },
      paymentsPreview: [],
      invoicesPreview: [],
    };
  }

  const customerId = customer.id;

  // LTV için ilgili customer'ın tüm ödemeleri
  const payments = await prisma.payment.findMany({
    where: {
      merchantId,
      customerId,
    },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      assetCode: true,
      amountAtomic: true,
      status: true,
      createdAt: true,
    },
  });

  const REVENUE_STATUSES = ["confirmed", "settled"];

  const totalAtomicByAsset: Record<string, bigint> = {};
  let paymentsCount = payments.length;
  let successfulPaymentsCount = 0;

  let firstPaymentAt: Date | null = null;
  let lastPaymentAt: Date | null = null;

  for (const p of payments) {
    if (!firstPaymentAt) {
      firstPaymentAt = p.createdAt;
    }
    lastPaymentAt = p.createdAt;

    if (REVENUE_STATUSES.includes(p.status)) {
      successfulPaymentsCount += 1;

      const current = totalAtomicByAsset[p.assetCode] ?? 0n;
      totalAtomicByAsset[p.assetCode] =
        current + BigInt(p.amountAtomic);
    }
  }

  // UI'da göstermek için son birkaç payment
  const paymentsPreview = payments.slice(-5).reverse(); // en son 5'i, yeni → eski

  // Customer'ın invoice'ları (preview)
  const invoices = await prisma.invoice.findMany({
    where: {
      merchantId,
      customerId,
    },
    orderBy: { createdAt: "desc" },
    take: 5,
    select: {
      id: true,
      currency: true,
      totalAtomic: true,
      status: true,
      createdAt: true,
    },
  });

  const invoicesPreview = invoices;

  return {
    subscription,
    customer,
    plan,
    ltv: {
      totalAtomicByAsset,
      paymentsCount,
      successfulPaymentsCount,
      firstPaymentAt,
      lastPaymentAt,
    },
    paymentsPreview,
    invoicesPreview,
  };
}

/* ------------------------------------------------------------------ */
/*  BACKWARD-COMPAT ALIASES (MEVCUT KODU BOZMAMAK İÇİN)               */
/* ------------------------------------------------------------------ */

/**
 * Eski isimle kullanılan servis:
 * payments.controller içinde import edilen `listMerchantSubscriptions`
 * bozulmasın diye, mevcut fonksiyona alias veriyoruz.
 */
export async function listMerchantSubscriptions(
  merchantId: string,
  filters: SubscriptionListFilters = {},
) {
  return listSubscriptionsForMerchant(merchantId, filters);
}

/* ------------------------------------------------------------------ */
/*  BACKWARD-COMPAT ALIASES (MEVCUT KODU BOZMAMAK İÇİN)               */
/* ------------------------------------------------------------------ */

/**
 * payments.controller içinde bazı yerlerde bu isimle import ediliyor olabilir.
 * Mevcut fonksiyonumuz getSubscriptionDetailForMerchant olduğu için alias veriyoruz.
 */
export async function getMerchantSubscriptionById(
  merchantId: string,
  subscriptionId: string,
) {
  return getSubscriptionDetailForMerchant(merchantId, subscriptionId);
}
