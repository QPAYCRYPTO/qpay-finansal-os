import { Prisma } from "@prisma/client";
import { prisma } from "../../core/prisma";
import type {
  GetMerchantCustomerByIdParams,
  ListMerchantCustomerInvoicesParams,
  ListMerchantCustomerSubscriptionsParams,
  ListMerchantCustomersParams,
  MerchantCustomerDetail,
  MerchantCustomerInvoiceItem,
  MerchantCustomerListItem,
  MerchantCustomerListResult,
  MerchantCustomerPaymentItem,
  MerchantCustomerSubscriptionItem,
  MerchantCustomerSummary,
} from "./customers.types";

/**
 * Merchant için müşteri listesini döner.
 * Filtre + pagination mantığı burada tutulur.
 */
export async function listMerchantCustomers(
  params: ListMerchantCustomersParams
): Promise<MerchantCustomerListResult> {
  const {
    merchantId,
    page = 1,
    pageSize = 20,
    search,
    status,
    country,
  } = params;

  const where: Prisma.CustomerWhereInput = {
    merchantId,
  };

  if (status) {
    where.status = status;
  }

  if (country) {
    where.country = country;
  }

  if (search) {
    where.OR = [
      {
        email: {
          contains: search,
          mode: "insensitive",
        },
      },
      {
        phone: {
          contains: search,
          mode: "insensitive",
        },
      },
    ];
  }

  const skip = (page - 1) * pageSize;

  const [rows, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: pageSize,
      select: {
        id: true,
        email: true,
        phone: true,
        country: true,
        status: true,
        riskScore: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            invoices: true,
            payments: true,
            subscriptions: true,
          },
        },
      },
    }),
    prisma.customer.count({ where }),
  ]);

  const items: MerchantCustomerListItem[] = rows.map((c) => ({
    id: c.id,
    email: c.email,
    phone: c.phone,
    country: c.country,
    status: c.status,
    riskScore: c.riskScore,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    invoiceCount: c._count.invoices,
    paymentCount: c._count.payments,
    subscriptionCount: c._count.subscriptions,
  }));

  return {
    items,
    page,
    pageSize,
    total,
  };
}

/**
 * Tek bir müşteri için detay + özet + son aktiviteleri döner.
 * LTV ve lastActivity hesapları burada yapılır.
 */
export async function getMerchantCustomerById(
  params: GetMerchantCustomerByIdParams
): Promise<MerchantCustomerDetail | null> {
  const { merchantId, customerId } = params;

  const customer = await prisma.customer.findFirst({
    where: {
      id: customerId,
      merchantId,
    },
    select: {
      id: true,
      email: true,
      phone: true,
      country: true,
      status: true,
      riskScore: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: {
          invoices: true,
          payments: true,
          subscriptions: true,
        },
      },
    },
  });

  if (!customer) {
    return null;
  }

  const [
    paymentsAgg,
    lastInvoice,
    lastPayment,
    lastSubscription,
    invoices,
    payments,
    subscriptions,
  ] = await Promise.all([
    prisma.payment.aggregate({
      where: {
        merchantId,
        customerId,
        status: {
          in: ["confirmed", "settled"],
        },
      },
      _sum: {
        amountAtomic: true,
      },
      _count: true,
    }),
    prisma.invoice.findFirst({
      where: {
        merchantId,
        customerId,
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        createdAt: true,
      },
    }),
    prisma.payment.findFirst({
      where: {
        merchantId,
        customerId,
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        createdAt: true,
      },
    }),
    prisma.subscription.findFirst({
      where: {
        merchantId,
        customerId,
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        createdAt: true,
      },
    }),
    prisma.invoice.findMany({
      where: {
        merchantId,
        customerId,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 20,
      select: {
        id: true,
        currency: true,
        totalAtomic: true,
        status: true,
        createdAt: true,
        dueDate: true,
      },
    }),
    prisma.payment.findMany({
      where: {
        merchantId,
        customerId,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 20,
      select: {
        id: true,
        assetCode: true,
        chainCode: true,
        amountAtomic: true,
        status: true,
        observedAt: true,
        settledAt: true,
        createdAt: true,
      },
    }),
    prisma.subscription.findMany({
      where: {
        merchantId,
        customerId,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 20,
      select: {
        id: true,
        planId: true,
        status: true,
        nextBillingAt: true,
        createdAt: true,
      },
    }),
  ]);

  const times: Date[] = [];
  if (lastInvoice?.createdAt) times.push(lastInvoice.createdAt);
  if (lastPayment?.createdAt) times.push(lastPayment.createdAt);
  if (lastSubscription?.createdAt) times.push(lastSubscription.createdAt);

  const lastActivityAt =
    times.length > 0
      ? new Date(Math.max(...times.map((d) => d.getTime())))
      : null;

  const ltvAtomic =
    (paymentsAgg._sum.amountAtomic as bigint | null) ?? (0n as bigint);

  const summary: MerchantCustomerSummary = {
    ltvAtomic,
    paymentsCount: paymentsAgg._count ?? 0,
    invoicesCount: customer._count.invoices,
    subscriptionsCount: customer._count.subscriptions,
    lastInvoiceAt: lastInvoice?.createdAt ?? null,
    lastPaymentAt: lastPayment?.createdAt ?? null,
    lastSubscriptionAt: lastSubscription?.createdAt ?? null,
    lastActivityAt,
  };

  const invoiceItems: MerchantCustomerInvoiceItem[] = invoices.map((inv) => ({
    id: inv.id,
    currency: inv.currency,
    totalAtomic: inv.totalAtomic as bigint,
    status: inv.status,
    createdAt: inv.createdAt,
    dueDate: inv.dueDate,
  }));

  const paymentItems: MerchantCustomerPaymentItem[] = payments.map((pay) => ({
    id: pay.id,
    assetCode: pay.assetCode,
    chainCode: pay.chainCode,
    amountAtomic: pay.amountAtomic as bigint,
    status: pay.status,
    observedAt: pay.observedAt,
    settledAt: pay.settledAt,
    createdAt: pay.createdAt,
  }));

  const subscriptionItems: MerchantCustomerSubscriptionItem[] =
    subscriptions.map((sub) => ({
      id: sub.id,
      planId: sub.planId,
      status: sub.status,
      nextBillingAt: sub.nextBillingAt,
      createdAt: sub.createdAt,
    }));

  return {
    id: customer.id,
    email: customer.email,
    phone: customer.phone,
    country: customer.country,
    status: customer.status,
    riskScore: customer.riskScore,
    createdAt: customer.createdAt,
    updatedAt: customer.updatedAt,
    summary,
    invoices: invoiceItems,
    payments: paymentItems,
    subscriptions: subscriptionItems,
  };
}

/**
 * Customer invoices list (ayrı endpoint için)
 * NOT: Customer merchant'e ait değilse null döner (controller 404 basar).
 */
export async function listMerchantCustomerInvoices(
  params: ListMerchantCustomerInvoicesParams
): Promise<MerchantCustomerInvoiceItem[] | null> {
  const { merchantId, customerId, limit = 20 } = params;

  const exists = await prisma.customer.findFirst({
    where: { id: customerId, merchantId },
    select: { id: true },
  });

  if (!exists) return null;

  const invoices = await prisma.invoice.findMany({
    where: {
      merchantId,
      customerId,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: limit,
    select: {
      id: true,
      currency: true,
      totalAtomic: true,
      status: true,
      createdAt: true,
      dueDate: true,
    },
  });

  return invoices.map((inv) => ({
    id: inv.id,
    currency: inv.currency,
    totalAtomic: inv.totalAtomic as bigint,
    status: inv.status,
    createdAt: inv.createdAt,
    dueDate: inv.dueDate,
  }));
}

/**
 * Customer subscriptions list (ayrı endpoint için)
 * NOT: Customer merchant'e ait değilse null döner (controller 404 basar).
 */
export async function listMerchantCustomerSubscriptions(
  params: ListMerchantCustomerSubscriptionsParams
): Promise<MerchantCustomerSubscriptionItem[] | null> {
  const { merchantId, customerId, limit = 20 } = params;

  const exists = await prisma.customer.findFirst({
    where: { id: customerId, merchantId },
    select: { id: true },
  });

  if (!exists) return null;

  const subscriptions = await prisma.subscription.findMany({
    where: {
      merchantId,
      customerId,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: limit,
    select: {
      id: true,
      planId: true,
      status: true,
      nextBillingAt: true,
      createdAt: true,
    },
  });

  return subscriptions.map((sub) => ({
    id: sub.id,
    planId: sub.planId,
    status: sub.status,
    nextBillingAt: sub.nextBillingAt,
    createdAt: sub.createdAt,
  }));
}
