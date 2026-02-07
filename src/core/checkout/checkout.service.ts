// src/core/checkout/checkout.service.ts

import { prisma } from "../db/prismaClient";
import { NewCheckoutInput } from "./checkout.types";
import { createPaymentFromCheckout } from "../../domain/payments/checkout.service";
import type { PaymentStatus } from "../../domain/payments/payments.types";
import type { PaymentLedgerOptions } from "../../domain/ledger/ledger.service";

/**
 * Yeni checkout oluşturur.
 *
 * Prisma şemasına göre Checkout modeli:
 *  - merchantId: string
 *  - customerId?: string | null
 *  - amountAtomic: BigInt
 *  - assetCode: string
 *  - expiresAt?: Date | null
 *  - status: string
 *  - metadata?: Json
 *
 * Eski input alanları (currency, chainCode, callbackUrl) metadata içine gömülür.
 */
export async function createCheckout(input: NewCheckoutInput) {
  const checkout = await prisma.checkout.create({
    data: {
      merchantId: input.merchantId,
      // NewCheckoutInput içinde varsa, şemaya uyumlu şekilde geçer
      customerId: (input as any).customerId ?? null,
      amountAtomic: input.amountAtomic,
      assetCode: input.assetCode,
      expiresAt: input.expiresAt ?? null,
      status: "created",
      metadata: {
        // Eski alanları çöpe atmayalım; metadata'da tutalım
        currency: (input as any).currency ?? null,
        chainCode: (input as any).chainCode ?? null,
        callbackUrl: (input as any).callbackUrl ?? null,
        ...(input.metadata ?? {}),
      },
    },
  });

  return checkout;
}

/**
 * Tekil checkout detayı.
 */
export async function getCheckoutById(id: string) {
  const checkout = await prisma.checkout.findUnique({
    where: { id },
  });

  return checkout;
}

/* ------------------------------------------------------------------ */
/*  CHECKOUT → PAYMENT + LEDGER (faz-3 helper)                        */
/* ------------------------------------------------------------------ */

export interface MarkCheckoutPaidInput {
  checkoutId: string;
  merchantId: string;

  assetCode: string;
  chainCode: string;
  amountAtomic: bigint;

  customerId?: string | null;
  invoiceId?: string | null;

  txHash?: string | null;
  status?: PaymentStatus; // default: "confirmed"

  observedAt?: Date | null;
  settledAt?: Date | null;

  ledgerOptions?: PaymentLedgerOptions;
}

/**
 * Checkout için bir Payment oluşturur ve aynı anda LedgerEntry yazar.
 *
 * Akış:
 *  1) checkout'ın gerçekten bu merchant'a ait olduğunu doğrular
 *  2) domain/payments tarafındaki createPaymentFromCheckout'i çağırır
 *     → Payment kaydı
 *     → LedgerEntry (PAYMENT_IN, vault_operational, credit)
 *  3) checkout.status alanını "confirmed" (veya senin belirlediğin state) yapar
 */
export async function markCheckoutPaid(
  input: MarkCheckoutPaidInput,
) {
  const {
    checkoutId,
    merchantId,
    assetCode,
    chainCode,
    amountAtomic,
    customerId,
    invoiceId,
    txHash,
    status,
    observedAt,
    settledAt,
    ledgerOptions,
  } = input;

  // 1) Checkout gerçekten bu merchant'ın mı?
  const checkout = await prisma.checkout.findFirst({
    where: {
      id: checkoutId,
      merchantId,
    },
  });

  if (!checkout) {
    throw new Error("Checkout not found for this merchant");
  }

  // 2) Payment + Ledger oluştur
  const payment = await createPaymentFromCheckout(
    {
      merchantId,
      checkoutId: checkout.id,
      customerId: customerId ?? (checkout as any).customerId ?? null,
      invoiceId: invoiceId ?? null,
      assetCode,
      chainCode,
      amountAtomic,
      txHash: txHash ?? null,
      status: status ?? ("confirmed" as PaymentStatus),
      observedAt: observedAt ?? new Date(),
      settledAt: settledAt ?? null,
    },
    ledgerOptions ?? {},
  );

  // 3) Checkout status güncelle (şimdilik "confirmed")
  const updatedCheckout = await prisma.checkout.update({
    where: { id: checkout.id },
    data: {
      status: "confirmed",
    },
  });

  return {
    checkout: updatedCheckout,
    payment,
  };
}

/**
 * Belirli bir merchant'a ait checkout listesini döner.
 */
export async function listCheckoutsForMerchant(
  merchantId: string,
  limit = 50,
) {
  const take = Math.min(Math.max(limit ?? 50, 1), 100);

  const items = await prisma.checkout.findMany({
    where: { merchantId },
    orderBy: { createdAt: "desc" },
    take,
  });

  return items;
}
