// src/domain/treasury/withdrawals.service.ts
import { prisma } from "../../core/db/prismaClient";
import type { Withdrawal } from "@prisma/client";
import { createLedgerEntryForWithdrawal } from "../ledger/ledger.service";
import { decrementVault } from "./vaults.service";


interface ListMerchantWithdrawalsParams {
  merchantId: string;
  status?: string;     // requested, pending, broadcasting, confirmed, completed, failed
  assetCode?: string;  // Withdrawal.assetCode
  chainCode?: string;  // Withdrawal.chainCode
  limit?: number;      // default 50, max 100
}

/**
 * Belirli bir merchant için withdrawal listesi.
 *
 * Prisma model (schema.prisma):
 *
 * model Withdrawal {
 *   id           String    @id @default(cuid())
 *   merchantId   String
 *   merchant     Merchant  @relation(fields: [merchantId], references: [id])
 *
 *   assetCode    String
 *   asset        Asset     @relation(fields: [assetCode], references: [code])
 *
 *   chainCode    String
 *   toAddress    String
 *   amountAtomic BigInt
 *   feeAtomic    BigInt
 *   status       String    // requested, pending, broadcasting, confirmed, completed, failed
 *
 *   createdAt    DateTime  @default(now())
 *   updatedAt    DateTime  @updatedAt
 * }
 */
export async function listMerchantWithdrawals(
  params: ListMerchantWithdrawalsParams,
) {
  const { merchantId, status, assetCode, chainCode, limit = 50 } = params;

  const safeLimit = Math.min(Math.max(limit || 50, 1), 100);

  const where: Record<string, unknown> = {
    merchantId,
  };

  if (status) {
    where.status = status;
  }

  if (assetCode) {
    where.assetCode = assetCode;
  }

  if (chainCode) {
    where.chainCode = chainCode;
  }

  const [items, total] = await Promise.all([
    prisma.withdrawal.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: safeLimit,
    }),
    prisma.withdrawal.count({ where }),
  ]);

  return { items, total };
}

export interface CreateWithdrawalForMerchantInput {
  merchantId: string;
  assetCode: string;
  chainCode: string;
  toAddress: string;
  amountAtomic: bigint;       // Faz-3: servis BigInt bekliyor
  feeAtomic?: bigint;         // opsiyonel, yoksa 0
}

/**
 * Merchant için yeni withdrawal kaydı oluşturur.
 *
 * Faz-3:
 *  - MerchantPolicy (STRICT / STANDARD / TRUSTED / VIP) dikkate alınır.
 *  - Policy'deki singleLimitAtomic + payoutChains kuralları uygulanır.
 *
 * Mode davranışı:
 *  - STRICT / STANDARD → her zaman "requested" (admin'e düşer)
 *  - TRUSTED → limit varsa ve amount <= limit → "pending", aksi halde "requested"
 *  - VIP → her zaman "pending"
 */
export async function createWithdrawalForMerchant(
  input: CreateWithdrawalForMerchantInput,
) {
  const {
    merchantId,
    assetCode,
    chainCode,
    toAddress,
    amountAtomic,
    feeAtomic,
  } = input;

  if (!merchantId) {
    throw new Error("merchantId zorunludur");
  }
  if (!assetCode) {
    throw new Error("assetCode zorunludur");
  }
  if (!chainCode) {
    throw new Error("chainCode zorunludur");
  }
  if (!toAddress) {
    throw new Error("toAddress zorunludur");
  }

  if (amountAtomic == null) {
    throw new Error("amountAtomic zorunludur");
  }
  if (amountAtomic <= BigInt(0)) {
    throw new Error("amountAtomic 0'dan büyük olmalıdır");
  }

  const safeFee = feeAtomic != null ? feeAtomic : BigInt(0);

  // ---------------------------------------------------------
  // MerchantPolicy'yi yükle ve mode / limit / chains uygula
  // ---------------------------------------------------------
  const merchantPolicy = await prisma.merchantPolicy.findUnique({
    where: { merchantId },
  });

  let nextStatus: string = "requested"; // default davranış (STRICT benzeri)

  if (merchantPolicy) {
    const mode = merchantPolicy.policyMode; // STRICT | STANDARD | TRUSTED | VIP
    const limit = merchantPolicy.singleLimitAtomic;
    const allowedChains = merchantPolicy.payoutChains || [];

    // Chain policy: payoutChains set'i doluysa, chainCode bu set içinde olmalı
    if (Array.isArray(allowedChains) && allowedChains.length > 0) {
      const normalizedAllowed = allowedChains.map((c) => c.toUpperCase());
      const currentChain = chainCode.toUpperCase();

      if (!normalizedAllowed.includes(currentChain)) {
        throw new Error(
          `Bu chain için payout izni yok (policy). İzin verilen zincirler: ${normalizedAllowed.join(
            ", ",
          )}`,
        );
      }
    }

    switch (mode) {
      case "STRICT":
      case "STANDARD": {
        // Her zaman admin approve akışına düşer
        nextStatus = "requested";
        break;
      }
      case "TRUSTED": {
        // Limit tanımlı ve amount <= limit ise otomatik "pending"
        if (typeof limit === "bigint" || typeof limit === "number") {
          const limitBigInt =
            typeof limit === "bigint"
              ? limit
              : BigInt(limit as unknown as number);

          if (amountAtomic <= limitBigInt) {
            nextStatus = "pending";
          } else {
            nextStatus = "requested";
          }
        } else {
          // Limit tanımlı değilse STRICT/STANDARD gibi davran
          nextStatus = "requested";
        }
        break;
      }
      case "VIP": {
        // Tamamen admin approval aşamasını atla, direkt pending
        nextStatus = "pending";
        break;
      }
      default: {
        nextStatus = "requested";
      }
    }
  }

  const withdrawal = await prisma.withdrawal.create({
    data: {
      merchantId,
      assetCode,
      chainCode,
      toAddress,
      amountAtomic,
      feeAtomic: safeFee,
      status: nextStatus,
    },
  });

  return withdrawal;
}

/**
 * Belirli bir merchant'a ait tekil withdrawal kaydını getirir.
 */
export async function getMerchantWithdrawalById(
  merchantId: string,
  withdrawalId: string,
) {
  return prisma.withdrawal.findFirst({
    where: {
      id: withdrawalId,
      merchantId,
    },
  });
}

/* ------------------------------------------------------------------ */
/*  STATUS WORKFLOW + LEDGER / VAULT ENTEGRASYONU                     */
/* ------------------------------------------------------------------ */

export interface UpdateWithdrawalStatusInput {
  withdrawalId: string;
  status: string;
  /** Admin tarafından tamamlanıyorsa opsiyonel adminId (sadece domain/log için) */
  adminId?: string;
}

/**
 * Genel status update helper.
 *
 * - "completed" durumunda:
 *    → completeWithdrawalWithLedger çağrılır (vault düş + ledger kaydı)
 * - Diğer durumlarda:
 *    → sadece status alanı güncellenir.
 */
export async function updateWithdrawalStatus(
  input: UpdateWithdrawalStatusInput,
): Promise<Withdrawal> {
  const { withdrawalId, status, adminId } = input;

  if (!withdrawalId) {
    throw new Error("withdrawalId zorunludur");
  }
  if (!status) {
    throw new Error("status zorunludur");
  }

  if (status === "completed") {
    return completeWithdrawalWithLedger(withdrawalId, adminId);
  }

  return prisma.withdrawal.update({
    where: { id: withdrawalId },
    data: { status },
  });
}

/**
 * Withdrawal'ı "completed" yapar,
 * ilgili merchant + asset için OPERATIONAL vault'tan bakiye düşer
 * ve ledger kaydı oluşturur.
 *
 * Tümü tek bir DB transaction'ı içinde çalışır.
 *
 * adminId opsiyoneldir:
 *  - şimdilik sadece log / domain context için kullanılır
 *  - DB şemasına yeni kolon eklemiyoruz (A/B/C yerine D seçeneği).
 */
async function completeWithdrawalWithLedger(
  withdrawalId: string,
  adminId?: string,
): Promise<Withdrawal> {
  // Basit domain logu (ileride event bus / audit log'a evrilebilir)
  // DB yazmıyoruz, sadece context taşıyoruz.
  console.info("[withdrawal] complete request", {
    withdrawalId,
    adminId: adminId || null,
  });

  return prisma.$transaction(async (tx) => {
    const w = await tx.withdrawal.findUnique({
      where: { id: withdrawalId },
    });

    if (!w) {
      throw new Error("Withdrawal bulunamadı");
    }

    // İdempotent: zaten completed ise aynen dön
    if (w.status === "completed") {
      return w;
    }

    // Basit state guard: requested → pending → (broadcasting/confirmed) → completed
    if (w.status === "failed" || w.status === "cancelled") {
      throw new Error(`Bu durumdan completed'a geçilemez: ${w.status}`);
    }

    // ---------------------------------------------------------
    // 1) İlgili vault'u bul (şimdilik: type = "operational")
    // ---------------------------------------------------------
    const vault = await tx.vault.findFirst({
      where: {
        merchantId: w.merchantId,
        assetCode: w.assetCode,
        type: "operational", // şimdilik fixed; ileride policy/treasury config ile genişler
      },
    });

    if (!vault) {
      throw new Error(
        "Withdrawal completion sırasında operational vault bulunamadı",
      );
    }

    // ---------------------------------------------------------
    // 2) Underflow kontrolü: bakiye yeterli mi?
    // ---------------------------------------------------------
    if (vault.balanceAtomic < w.amountAtomic) {
      throw new Error("Vault bakiyesi yetersiz (withdrawal completion)");
    }

    // ---------------------------------------------------------
    // 3) Vault bakiyesini düş (tek noktadan, tx destekli)
    // ---------------------------------------------------------
    await decrementVault({
     vaultId: vault.id,
     amountAtomic: w.amountAtomic,
     tx,
   });

    const usedVaultId: string | null = vault.id;

    // ---------------------------------------------------------
    // 4) LedgerEntry: WITHDRAWAL_OUT, debit
    // ---------------------------------------------------------
    await createLedgerEntryForWithdrawal(
      w,
      {
        account: "vault_operational",
        side: "debit",
        txType: "WITHDRAWAL_OUT",
        vaultId: usedVaultId,
      },
      tx,
    );

    const updated = await tx.withdrawal.update({
      where: { id: w.id },
      data: {
        status: "completed",
      },
    });

    if (adminId) {
      console.info("[withdrawal] completed_by_admin", {
        withdrawalId: updated.id,
        adminId,
      });
    }

    return updated;
  });
}
