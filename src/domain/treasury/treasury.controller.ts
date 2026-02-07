// src/domain/treasury/treasury.controller.ts
import type { Request, Response } from "express";
import {
  listMerchantVaults,
  getMerchantVaultById,
} from "./vaults.service";
import {
  listMerchantWithdrawals,
  createWithdrawalForMerchant,
} from "./withdrawals.service";

/** BigInt alanlarını JSON için güvenli hale getir (string'e çevir) */
function serializeBigInt<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, v) =>
      typeof v === "bigint" ? v.toString() : v,
    ),
  );
}

/** amountAtomic / feeAtomic için normalize helper (payments.controller ile aynı mantık) */
function normalizeAtomic(
  value: string | number | bigint | undefined | null,
  fieldName = "amountAtomic",
): bigint {
  if (value == null) {
    throw new Error(`${fieldName} zorunludur`);
  }
  if (typeof value === "bigint") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error(`${fieldName} geçerli bir sayı olmalıdır`);
    }
    return BigInt(Math.trunc(value));
  }
  // string
  return BigInt(value);
}

/**
 * GET /api/merchant/treasury/vaults
 *
 * Query:
 *  - assetCode?: string  → Vault.assetCode
 *  - type?: string       → Vault.type (operational, treasury, risk ...)
 *  - limit?: number      → default 50, max 100
 *
 * Faz-3:
 *  - merchantId auth middleware'den gelir (req.merchant.id)
 */
export const listVaults = async (req: Request, res: Response) => {
  try {
    const anyReq = req as any;
    const merchantId: string | undefined = anyReq.merchant?.id;

    if (!merchantId) {
      return res.status(401).json({
        ok: false,
        error: { message: "Merchant kimliği bulunamadı" },
      });
    }

    const { assetCode, type, limit } = req.query as {
      assetCode?: string;
      type?: string;
      limit?: string;
    };

    const parsedLimit = Number.parseInt(limit || "50", 10);
    const safeLimit = Math.min(
      Math.max(Number.isFinite(parsedLimit) ? parsedLimit : 50, 1),
      100,
    );

    const { items, total } = await listMerchantVaults({
      merchantId,
      assetCode,
      type,
      limit: safeLimit,
    });

    const safeItems = serializeBigInt(items);

    return res.json({
      ok: true,
      data: {
        items: safeItems,
        total,
      },
    });
  } catch (err) {
    console.error("[treasury.controller] listVaults error:", err);
    return res.status(500).json({
      ok: false,
      error: {
        message: "Vault listesi alınırken bir hata oluştu",
      },
    });
  }
};

/**
 * GET /api/merchant/treasury/vaults/:id
 *
 * Tekil vault detayı
 */
export const getVaultById = async (req: Request, res: Response) => {
  try {
    const anyReq = req as any;
    const merchantId: string | undefined = anyReq.merchant?.id;

    if (!merchantId) {
      return res.status(401).json({
        ok: false,
        error: { message: "Merchant kimliği bulunamadı" },
      });
    }

    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        ok: false,
        error: { message: "Vault id zorunludur" },
      });
    }

    const vault = await getMerchantVaultById(merchantId, id);

    if (!vault) {
      return res.status(404).json({
        ok: false,
        error: { message: "Vault bulunamadı" },
      });
    }

    const safeVault = serializeBigInt(vault);

    return res.json({
      ok: true,
      data: {
        vault: safeVault,
      },
    });
  } catch (err) {
    console.error("[treasury.controller] getVaultById error:", err);
    return res.status(500).json({
      ok: false,
      error: {
        message: "Vault detayı alınırken bir hata oluştu",
      },
    });
  }
};

/* ------------------------------------------------------------------ */
/*  WITHDRAWALS (Merchant çekim talepleri)                            */
/* ------------------------------------------------------------------ */

/**
 * POST /api/merchant/treasury/withdraw
 *
 * Body:
 *  - assetCode: string        → Withdrawal.assetCode
 *  - chainCode: string        → Withdrawal.chainCode
 *  - toAddress: string        → Çekim adresi
 *  - amountAtomic: string|number|bigint
 *  - feeAtomic?: string|number|bigint  (opsiyonel, default 0)
 *  - vaultId?: string         → Hangi vault'tan çekilecek (opsiyonel, policy içine yazılır)
 *
 * Faz-3:
 *  - Basit seviye doğrulama
 *  - Eğer vaultId verilmişse:
 *      * merchant'a ait mi?
 *      * assetCode eşleşiyor mu?
 *      * balanceAtomic >= amountAtomic mi? (yeterli bakiye kontrolü)
 *  - Withdrawal.status = "requested"
 *  - Vault bakiyesi & ledger update'i ileriki fazlarda yapılacak.
 */
export const createWithdrawalForCurrentMerchantHandler = async (
  req: Request,
  res: Response,
) => {
  try {
    const anyReq = req as any;
    const merchantId: string | undefined = anyReq.merchant?.id;

    if (!merchantId) {
      return res.status(401).json({
        ok: false,
        error: { message: "Merchant kimliği bulunamadı" },
      });
    }

    const {
      assetCode,
      chainCode,
      toAddress,
      amountAtomic,
      feeAtomic,
      vaultId,
    } = (req.body || {}) as {
      assetCode?: string;
      chainCode?: string;
      toAddress?: string;
      amountAtomic?: string | number | bigint;
      feeAtomic?: string | number | bigint;
      vaultId?: string;
    };

    if (!assetCode || !chainCode || !toAddress) {
      return res.status(400).json({
        ok: false,
        error: {
          message:
            "assetCode, chainCode ve toAddress alanları zorunludur",
        },
      });
    }

    let amount: bigint;
    let fee: bigint;
    try {
      amount = normalizeAtomic(amountAtomic, "amountAtomic");
      fee =
        feeAtomic != null
          ? normalizeAtomic(feeAtomic, "feeAtomic")
          : BigInt(0);
    } catch (parseErr: any) {
      return res.status(400).json({
        ok: false,
        error: { message: parseErr?.message || "Tutar alanı hatalı" },
      });
    }

    // Eğer vaultId verilmişse, basit doğrulamalar
    if (vaultId) {
      const vault = await getMerchantVaultById(merchantId, vaultId);
      if (!vault) {
        return res.status(404).json({
          ok: false,
          error: { message: "Vault bulunamadı" },
        });
      }

      if (vault.assetCode !== assetCode) {
        return res.status(400).json({
          ok: false,
          error: {
            message:
              "Vault assetCode ile çekim assetCode birbirini tutmuyor",
          },
        });
      }

      const balance =
        typeof vault.balanceAtomic === "bigint"
          ? vault.balanceAtomic
          : BigInt(vault.balanceAtomic as any);

      if (balance < amount) {
        return res.status(400).json({
          ok: false,
          error: {
            message:
              "Yetersiz bakiye: vault balanceAtomic, amountAtomic değerinden küçük",
          },
        });
      }
    }

    // Servis katmanı üzerinden withdrawal oluştur
    const withdrawal = await createWithdrawalForMerchant({
      merchantId,
      assetCode,
      chainCode,
      toAddress,
      amountAtomic: amount,
      feeAtomic: fee,
      policy: vaultId ? { vaultId } : undefined,
    });

    const safeWithdrawal = serializeBigInt(withdrawal);

    return res.status(201).json({
      ok: true,
      data: {
        withdrawal: safeWithdrawal,
      },
    });
  } catch (err) {
    console.error(
      "[treasury.controller] createWithdrawal error:",
      err,
    );

    const msg =
      err && typeof err.message === "string"
        ? err.message
        : "Withdrawal oluşturulurken bir hata oluştu";

     // Policy / limit kaynaklı bilinen iş hataları → 400
    const isPolicyError =
      typeof msg === "string" &&
      (
        msg.includes("payout izni yok (policy)") || // Bu chain için payout izni yok (policy)...
        msg.includes("limit") ||                    // limit üstü hatalar
        msg.includes("policy")                      // Genel policy ihlalleri
      );   

    const statusCode = isPolicyError ? 400 : 500; 

    return res.status(statusCode).json({
      ok: false,
      error: {
        message: "Withdrawal oluşturulurken bir hata oluştu",
      },
    });
  }
};

/**
 * GET /api/merchant/treasury/withdrawals
 *
 * Query:
 *  - status?: string      → Withdrawal.status
 *  - assetCode?: string   → Withdrawal.assetCode
 *  - chainCode?: string   → Withdrawal.chainCode
 *  - limit?: number       → default 50, max 100
 */
export const listWithdrawalsForCurrentMerchantHandler = async (
  req: Request,
  res: Response,
) => {
  try {
    const anyReq = req as any;
    const merchantId: string | undefined = anyReq.merchant?.id;

    if (!merchantId) {
      return res.status(401).json({
        ok: false,
        error: { message: "Merchant kimliği bulunamadı" },
      });
    }

    const { status, assetCode, chainCode, limit } = req.query as {
      status?: string;
      assetCode?: string;
      chainCode?: string;
      limit?: string;
    };

    const parsedLimit = Number.parseInt(limit || "50", 10);
    const safeLimit = Math.min(
      Math.max(Number.isFinite(parsedLimit) ? parsedLimit : 50, 1),
      100,
    );

    // Servis katmanı üzerinden listele
    const { items, total } = await listMerchantWithdrawals({
      merchantId,
      status,
      assetCode,
      chainCode,
      limit: safeLimit,
    });

    const safeItems = serializeBigInt(items);

    return res.json({
      ok: true,
      data: {
        items: safeItems,
        total,
      },
    });
  } catch (err) {
    console.error(
      "[treasury.controller] listWithdrawals error:",
      err,
    );
    return res.status(500).json({
      ok: false,
      error: {
        message: "Withdrawal listesi alınırken bir hata oluştu",
      },
    });
  }
};
