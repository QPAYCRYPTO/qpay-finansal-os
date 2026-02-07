// src/domain/ledger/ledger.service.ts

import type {
  LedgerListOptions,
  LedgerListResult,
  LedgerSide,
} from "./ledger.types";
import { findMerchantLedgerEntries } from "./ledger.repository";
import { prisma } from "../../core/db/prismaClient";
import type { Payment, Withdrawal, Prisma } from "@prisma/client";

/**
 * Domain seviyesinde ledger listesi.
 * Controller query string'i parse eder, buraya typed opsiyonlar gelir.
 */
export async function listMerchantLedger(
  options: LedgerListOptions,
): Promise<LedgerListResult> {
  // Şimdilik ekstra domain kuralı yok, doğrudan repository'e paslıyoruz.
  // İleride:
  //  - risk filtresi
  //  - account mapping
  //  - txType grouping
  // gibi kurallar buraya eklenir.
  return findMerchantLedgerEntries(options);
}

/* ------------------------------------------------------------------ */
/*  PAYMENT → LEDGER ENTRY HELPER                                     */
/* ------------------------------------------------------------------ */

export interface PaymentLedgerOptions {
  account?: string;         // varsayılan: "vault_operational"
  side?: LedgerSide;        // varsayılan: "credit"
  txType?: string;          // varsayılan: "PAYMENT_IN"
  vaultId?: string | null;  // ileride operational / treasury ayrımı için
}

/**
 * Bir Payment için temel ledger kaydı oluşturur.
 *
 * Varsayılanlar:
 *  - account  → "vault_operational"
 *  - side     → "credit"
 *  - txType   → "PAYMENT_IN"
 *
 * İleride:
 *  - FX / Fee / Risk için ek satırlar eklenebilir.
 */
export async function createLedgerEntryForPayment(
  payment: Payment,
  options: PaymentLedgerOptions = {},
  txOverride?: Prisma.TransactionClient,
) {
  const {
    account = "vault_operational",
    side = "credit",
    txType = "PAYMENT_IN",
    vaultId = null,
  } = options;

  // amountAtomic 0 veya negatif ise (teorik olarak) ledger yazmanın anlamı yok
  if (!payment.amountAtomic || payment.amountAtomic === BigInt(0)) {
    return;
  }

  const client = txOverride ?? prisma;

  await client.ledgerEntry.create({
    data: {
      merchantId: payment.merchantId,
      assetCode: payment.assetCode,
      account,
      side,
      amountAtomic: payment.amountAtomic,
      txType,
      referenceId: payment.id, // referans olarak payment ID
      paymentId: payment.id,
      vaultId: vaultId ?? undefined,
    },
  });
}

/* ------------------------------------------------------------------ */
/*  WITHDRAWAL → LEDGER ENTRY HELPER                                  */
/* ------------------------------------------------------------------ */

export interface WithdrawalLedgerOptions {
  account?: string;         // varsayılan: "vault_operational"
  side?: LedgerSide;        // varsayılan: "debit"
  txType?: string;          // varsayılan: "WITHDRAWAL_OUT"
  vaultId?: string | null;  // hangi vault'tan çıktı
}

/**
 * Bir Withdrawal için temel ledger kaydı oluşturur.
 *
 * Varsayılanlar:
 *  - account  → "vault_operational"
 *  - side     → "debit"
 *  - txType   → "WITHDRAWAL_OUT"
 */
export async function createLedgerEntryForWithdrawal(
  withdrawal: Withdrawal,
  options: WithdrawalLedgerOptions = {},
  txOverride?: Prisma.TransactionClient,
) {
  const {
    account = "vault_operational",
    side = "debit",
    txType = "WITHDRAWAL_OUT",
    vaultId = null,
  } = options;

  if (!withdrawal.amountAtomic || withdrawal.amountAtomic === BigInt(0)) {
    return;
  }

  const client = txOverride ?? prisma;

  await client.ledgerEntry.create({
    data: {
      merchantId: withdrawal.merchantId,
      assetCode: withdrawal.assetCode,
      account,
      side,
      amountAtomic: withdrawal.amountAtomic,
      txType,
      referenceId: withdrawal.id,
      paymentId: null,
      vaultId: vaultId ?? undefined,
    },
  });
}
