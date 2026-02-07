// src/domain/payments/checkout.service.ts

import type { Payment } from "@prisma/client";
import { prisma } from "../../core/db/prismaClient";
import type { PaymentStatus } from "./payments.types";
import {
  createLedgerEntryForPayment,
  type PaymentLedgerOptions,
} from "../ledger/ledger.service";

/**
 * Checkout üzerinden gelen bir ödeme için kullanılacak temel parametreler.
 *
 * Not:
 *  - amountAtomic BigInt olmalı (atomic units).
 *  - status verilmezse varsayılan "detected" kullanılır.
 */
export interface CreateCheckoutPaymentInput {
  merchantId: string;

  checkoutId?: string | null;
  customerId?: string | null;
  invoiceId?: string | null; // 👈 Şimdilik DB'de yok, ileride migrate ile eklenecek

  assetCode: string;
  chainCode: string;
  amountAtomic: bigint;

  txHash?: string | null;
  status?: PaymentStatus;

  observedAt?: Date | null;
  settledAt?: Date | null;
}

/**
 * Checkout akışında Payment kaydı oluşturur ve
 * aynı anda ledger tarafına "PAYMENT_IN" entry'si yazar.
 *
 * İleride:
 *  - Gas / fee ayrıştırma
 *  - Multi-entry ledger (fee, fx vs.) buradan genişletilir.
 */
export async function createPaymentFromCheckout(
  input: CreateCheckoutPaymentInput,
  ledgerOptions: PaymentLedgerOptions = {},
): Promise<Payment> {
  const {
    merchantId,
    checkoutId,
    customerId,
    invoiceId, // 👈 Şu an prisma.create'de kullanmıyoruz, type seviyesinde duruyor
    assetCode,
    chainCode,
    amountAtomic,
    txHash,
    status,
    observedAt,
    settledAt,
  } = input;

  const effectiveStatus: PaymentStatus = status ?? "detected";

  // 1) Payment kaydını oluştur
  const payment = await prisma.payment.create({
    data: {
      merchantId,
      checkoutId: checkoutId ?? null,
      customerId: customerId ?? null,
      // invoiceId: invoiceId ?? null, // ❌ Şu anki Prisma şemasında yok, bu yüzden kaldırdık

      assetCode,
      chainCode,
      amountAtomic,

      txHash: txHash ?? null,
      status: effectiveStatus,

      confirmations: 0,
      observedAt: observedAt ?? null,
      settledAt: settledAt ?? null,
    },
  });

  // 2) Ledger entry yaz
  await createLedgerEntryForPayment(payment, ledgerOptions);

  return payment;
}
