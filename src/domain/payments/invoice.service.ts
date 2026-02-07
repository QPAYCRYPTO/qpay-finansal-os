// src/domain/payments/invoice.service.ts

import { prisma } from "../../core/db/prismaClient";
import {
  CreateInvoiceInput,
  ListInvoicesQuery,
  InvoiceStatus,
} from "./payments.types";

/**
 * totalAtomic tipini (bigint | number | string) tek noktada BigInt'e çevirir.
 * Böylece controller tarafında tekrar tekrar dönüşüm yapmak zorunda kalmayız.
 */
function normalizeTotalAtomic(value: bigint | number | string): bigint {
  if (typeof value === "bigint") return value;

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error("totalAtomic must be a finite number");
    }
    return BigInt(Math.trunc(value));
  }

  // string case
  return BigInt(value);
}

/**
 * Yeni bir invoice oluşturur.
 * Faz-3’te:
 *  - items tablosu
 *  - FX hesaplama
 *  - otomatize status (dueDate / paid vs.)
 * buraya eklenecek.
 */
export async function createInvoice(input: CreateInvoiceInput) {
  const totalAtomic = normalizeTotalAtomic(input.totalAtomic);

  const invoice = await prisma.invoice.create({
    data: {
      merchantId: input.merchantId,
      customerId: input.customerId ?? null,
      currency: input.currency,
      totalAtomic,
      dueDate: input.dueDate ?? null,
      status: input.status ?? "draft",
      metadata: input.metadata ?? {},
    },
  });

  return invoice;
}

/**
 * Merchant bazlı invoice listesi.
 * Basit filtre:
 *  - merchantId zorunlu
 *  - status opsiyonel
 *  - limit varsayılan 50, max 100
 */
export async function listInvoicesForMerchant(query: ListInvoicesQuery) {
  const { merchantId, status, limit } = query;

  const take = Math.min(Math.max(limit ?? 50, 1), 100);

  const invoices = await prisma.invoice.findMany({
    where: {
      merchantId,
      ...(status ? { status } : {}),
    },
    orderBy: { createdAt: "desc" },
    take,
  });

  return invoices;
}

/**
 * Tekil invoice detayı.
 */
export async function getInvoiceById(id: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id },
  });

  return invoice;
}

/**
 * Invoice status güncellemesi.
 * Ör: draft → sent, sent → paid, paid → refunded vs.
 */
export async function updateInvoiceStatus(
  id: string,
  status: InvoiceStatus,
) {
  const invoice = await prisma.invoice.update({
    where: { id },
    data: { status },
  });

  return invoice;
}

/* ------------------------------------------------------------------ */
/*  Invoice + Payments detayı (faz-3 helper)                          */
/* ------------------------------------------------------------------ */

/**
 * Belirli bir invoice için, aynı müşteri (customerId) altındaki ödemeleri döner.
 *
 * Not:
 *  - Şema'da Payment tarafında invoiceId olmadığı için connection
 *    customerId üzerinden kuruluyor.
 *  - İleride invoiceId eklersen, buradaki where şartı genişletilir.
 */
export async function getInvoiceWithPaymentsForMerchant(
  merchantId: string,
  invoiceId: string,
) {
  // Önce invoice gerçekten bu merchant'a mı ait kontrol et
  const invoice = await prisma.invoice.findFirst({
    where: {
      id: invoiceId,
      merchantId,
    },
  });

  if (!invoice) {
    return null;
  }

  // Aynı merchant + customer için payments
  const paymentsWhere: any = {
    merchantId,
  };

  if (invoice.customerId) {
    paymentsWhere.customerId = invoice.customerId;
  }

  const [payments, paymentsAgg] = await Promise.all([
    prisma.payment.findMany({
      where: paymentsWhere,
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.payment.aggregate({
      where: {
        ...paymentsWhere,
        status: {
          in: ["confirmed", "settled"],
        },
      },
      _sum: {
        amountAtomic: true,
      },
      _count: true,
    }),
  ]);

  const totalPaidAtomic =
    (paymentsAgg._sum.amountAtomic as bigint | null) ?? 0n;

  return {
    invoice,
    payments,
    paymentsSummary: {
      totalPaidAtomic,
      count: paymentsAgg._count ?? 0,
    },
  };
}
