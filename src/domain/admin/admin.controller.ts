// src/domain/admin/admin.controller.ts
import type { Request, Response } from "express";
import {
  listMerchantWithdrawals,
  getMerchantWithdrawalById,
  updateWithdrawalStatus,
} from "../treasury/withdrawals.service";
import { prisma } from "../../core/db/prismaClient";

/**
 * BigInt alanlarını JSON için güvenli hale getir (string'e çevir).
 * Treasury controller'daki ile aynı mantık.
 */
function serializeBigInt<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, v) =>
      typeof v === "bigint" ? v.toString() : v,
    ),
  );
}

/* ------------------------------------------------------------------ */
/*  ADMIN – GLOBAL WITHDRAWALS (TÜM MERCHANT'LAR)                      */
/* ------------------------------------------------------------------ */

/**
 * GET /api/admin/withdrawals
 *
 * Query (hepsi opsiyonel):
 *  - merchantId?: string   → Withdrawal.merchantId
 *  - status?: string       → Withdrawal.status
 *  - assetCode?: string    → Withdrawal.assetCode
 *  - chainCode?: string    → Withdrawal.chainCode
 *  - fromDate?: string     → ISO date (createdAt >= fromDate)
 *  - toDate?: string       → ISO date (createdAt <= toDate)
 *  - limit?: number        → default 50, max 100 (burada max 200)
 *
 * Amaç:
 *  - Finans / risk ekibi için global withdrawal konsolu
 *  - Merchant filtresi isteğe bağlı
 *
 * Not:
 *  - Kayıtların başlangıç status değerleri MerchantPolicy'ye göre
 *    treasury.withdrawals.service içindeki createWithdrawalForMerchant
 *    tarafından belirlenir:
 *      STRICT/STANDARD → requested
 *      TRUSTED         → requested veya pending (limite göre)
 *      VIP             → pending
 *  - Buradaki endpoint sadece filtreleme ve listelemeyi yapar.
 */
export const listAllWithdrawalsForAdmin = async (
  req: Request,
  res: Response,
) => {
  try {
    const {
      merchantId,
      status,
      assetCode,
      chainCode,
      fromDate,
      toDate,
      limit,
    } = req.query as {
      merchantId?: string;
      status?: string;
      assetCode?: string;
      chainCode?: string;
      fromDate?: string;
      toDate?: string;
      limit?: string;
    };

    const parsedLimit = Number.parseInt(limit || "50", 10);
    const safeLimit = Math.min(
      Math.max(Number.isFinite(parsedLimit) ? parsedLimit : 50, 1),
      200,
    );

    const where: any = {};

    if (merchantId) {
      where.merchantId = merchantId;
    }
    if (status) {
      where.status = status;
    }
    if (assetCode) {
      where.assetCode = assetCode;
    }
    if (chainCode) {
      where.chainCode = chainCode;
    }

    if (fromDate) {
      const d = new Date(fromDate);
      if (Number.isNaN(d.getTime())) {
        return res.status(400).json({
          ok: false,
          error: { message: "fromDate geçerli bir tarih olmalıdır" },
        });
      }
      where.createdAt = { ...(where.createdAt || {}), gte: d };
    }

    if (toDate) {
      const d = new Date(toDate);
      if (Number.isNaN(d.getTime())) {
        return res.status(400).json({
          ok: false,
          error: { message: "toDate geçerli bir tarih olmalıdır" },
        });
      }
      where.createdAt = { ...(where.createdAt || {}), lte: d };
    }

    const [items, total] = await Promise.all([
      prisma.withdrawal.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: safeLimit,
      }),
      prisma.withdrawal.count({ where }),
    ]);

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
      "[admin.controller] listAllWithdrawalsForAdmin error:",
      err,
    );
    return res.status(500).json({
      ok: false,
      error: {
        message:
          "Global withdrawal listesi alınırken bir hata oluştu",
      },
    });
  }
};

/* ------------------------------------------------------------------ */
/*  ADMIN – MERCHANT WITHDRAWALS                                      */
/* ------------------------------------------------------------------ */

/**
 * GET /api/admin/merchants/:merchantId/withdrawals
 *
 * Query:
 *  - status?: string      → Withdrawal.status
 *  - assetCode?: string   → Withdrawal.assetCode
 *  - chainCode?: string   → Withdrawal.chainCode
 *  - limit?: number       → default 50, max 100
 *
 * Not:
 *  - Admin tarafı olduğu için auth kontrolü route seviyesinde (authAdmin) yapılır.
 *  - Policy (STRICT / TRUSTED / VIP) burada sadece hangi kayıtların
 *    requested/pending olarak listede görüneceğini etkiler; akış kontrolleri
 *    approve/complete handler'larında yapılır.
 */
export const listMerchantWithdrawalsForAdmin = async (
  req: Request,
  res: Response,
) => {
  try {
    const { merchantId } = req.params as { merchantId?: string };

    if (!merchantId) {
      return res.status(400).json({
        ok: false,
        error: { message: "merchantId parametresi zorunludur" },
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
      "[admin.controller] listMerchantWithdrawalsForAdmin error:",
      err,
    );
    return res.status(500).json({
      ok: false,
      error: {
        message:
          "Merchant withdrawal listesi alınırken bir hata oluştu",
      },
    });
  }
};

/**
 * Admin için yardımcı: önce merchant+withdrawal var mı kontrol eder.
 */
async function loadMerchantWithdrawalOr404(
  res: Response,
  merchantId: string | undefined,
  withdrawalId: string | undefined,
) {
  if (!merchantId) {
    res.status(400).json({
      ok: false,
      error: { message: "merchantId parametresi zorunludur" },
    });
    return null;
  }
  if (!withdrawalId) {
    res.status(400).json({
      ok: false,
      error: { message: "withdrawalId parametresi zorunludur" },
    });
    return null;
  }

  const withdrawal = await getMerchantWithdrawalById(
    merchantId,
    withdrawalId,
  );

  if (!withdrawal) {
    res.status(404).json({
      ok: false,
      error: { message: "Withdrawal bulunamadı" },
    });
    return null;
  }

  return withdrawal;
}

/**
 * POST /api/admin/merchants/:merchantId/withdrawals/:withdrawalId/approve
 *
 * Admin onay akışı:
 *  - Sadece status === "requested" olan kayıtlar onaylanır.
 *  - Status → "pending" yapılır.
 *
 * Policy ile ilişki:
 *  - STRICT / STANDARD:
 *      → createWithdrawalForMerchant her zaman "requested" açar.
 *        Buradan geçmek ZORUNLU.
 *  - TRUSTED:
 *      → amount > singleLimitAtomic ise "requested" açılır,
 *        bu endpoint üzerinden admin onayı gerekir.
 *      → amount <= singleLimitAtomic ise zaten "pending" açılır,
 *        burada tekrar approve olmaz (UI'de buton da disable).
 *  - VIP:
 *      → Her zaman "pending" açılır; bu endpoint'e hiç gelmez.
 */
export const approveWithdrawalForMerchantHandler = async (
  req: Request,
  res: Response,
) => {
  try {
    const { merchantId, withdrawalId } = req.params as {
      merchantId?: string;
      withdrawalId?: string;
    };

    const withdrawal = await loadMerchantWithdrawalOr404(
      res,
      merchantId,
      withdrawalId,
    );
    if (!withdrawal) {
      return;
    }

    if (withdrawal.status !== "requested") {
      return res.status(400).json({
        ok: false,
        error: {
          message:
            "Sadece 'requested' durumundaki withdrawal kayıtları onaylanabilir",
        },
      });
    }

    const updated = await updateWithdrawalStatus({
      withdrawalId: withdrawal.id,
      status: "pending",
    });

    const safeUpdated = serializeBigInt(updated);

    return res.json({
      ok: true,
      data: {
        withdrawal: safeUpdated,
      },
    });
  } catch (err) {
    console.error(
      "[admin.controller] approveWithdrawalForMerchantHandler error:",
      err,
    );
    return res.status(500).json({
      ok: false,
      error: {
        message:
          "Withdrawal onaylanırken bir hata oluştu",
      },
    });
  }
};

/**
 * POST /api/admin/merchants/:merchantId/withdrawals/:withdrawalId/reject
 *
 * Red akışı:
 *  - Sadece status === "requested" olan kayıtlar reddedilir.
 *  - Status → "failed" yapılır (şimdilik red = failed).
 *
 * Policy ile ilişki:
 *  - STRICT / STANDARD:
 *      → Admin her requested kaydı reddedebilir.
 *  - TRUSTED:
 *      → Sadece limit üstü (requested açılan) kayıtlar reddedilebilir.
 *  - VIP:
 *      → requested kayıt oluşmadığı için burada işleme girmez.
 */
export const rejectWithdrawalForMerchantHandler = async (
  req: Request,
  res: Response,
) => {
  try {
    const { merchantId, withdrawalId } = req.params as {
      merchantId?: string;
      withdrawalId?: string;
    };

    const withdrawal = await loadMerchantWithdrawalOr404(
      res,
      merchantId,
      withdrawalId,
    );
    if (!withdrawal) {
      return;
    }

    if (withdrawal.status !== "requested") {
      return res.status(400).json({
        ok: false,
        error: {
          message:
            "Sadece 'requested' durumundaki withdrawal kayıtları reddedilebilir",
        },
      });
    }

    const updated = await updateWithdrawalStatus({
      withdrawalId: withdrawal.id,
      status: "failed",
    });

    const safeUpdated = serializeBigInt(updated);

    return res.json({
      ok: true,
      data: {
        withdrawal: safeUpdated,
      },
    });
  } catch (err) {
    console.error(
      "[admin.controller] rejectWithdrawalForMerchantHandler error:",
      err,
    );
    return res.status(500).json({
      ok: false,
      error: {
        message:
          "Withdrawal reddedilirken bir hata oluştu",
      },
    });
  }
};

/**
 * POST /api/admin/merchants/:merchantId/withdrawals/:withdrawalId/complete
 *
 * Amaç:
 *  - Admin tarafı "çekim tamamlandı" dediğinde:
 *      * Withdrawal status → "completed"
 *      * withdrawals.service içindeki completeWithdrawalWithLedger
 *        tetiklenir:
 *          - İlgili vault'tan bakiye düşülür (policy/konfig'e göre)
 *          - LedgerEntry WITHDRAWAL_OUT / debit kaydı yazılır
 *
 * Status kuralı:
 *  - Sadece status === "pending" olan kayıtlar tamamlanabilir.
 *
 * Policy ile ilişki:
 *  - STRICT / STANDARD:
 *      → Admin önce approve (requested→pending), sonra complete yapar.
 *  - TRUSTED:
 *      → Limit altı işlemler direkt pending açılır, admin sadece complete eder.
 *      → Limit üstü işlemler önce approve, sonra complete ister.
 *  - VIP:
 *      → Her zaman pending açılır, admin sadece complete eder
 *        (veya ileride worker bu endpoint'e düşmeden otomatik tamamlar).
 */
export const completeWithdrawalForMerchantHandler = async (
  req: Request,
  res: Response,
) => {
  try {
    const { merchantId, withdrawalId } = req.params as {
      merchantId?: string;
      withdrawalId?: string;
    };

    const withdrawal = await loadMerchantWithdrawalOr404(
      res,
      merchantId,
      withdrawalId,
    );
    if (!withdrawal) {
      return;
    }

    // Şimdilik sadece "pending" durumundan completed'a izin verelim.
    if (withdrawal.status !== "pending") {
      return res.status(400).json({
        ok: false,
        error: {
          message:
            "Sadece 'pending' durumundaki withdrawal kayıtları tamamlanabilir",
        },
      });
    }

    // Admin kimliği (auth middleware'in req.admin veya req.user altına yazdığını varsayıyoruz)
    const anyReq = req as any;
    const adminId: string | undefined =
      anyReq.admin?.id || anyReq.user?.id || undefined;

    const updated = await updateWithdrawalStatus({
      withdrawalId: withdrawal.id,
      status: "completed",
      adminId, // sadece domain/log için, DB şeması değişmedi
    });

    const safeUpdated = serializeBigInt(updated);

    return res.json({
      ok: true,
      data: {
        withdrawal: safeUpdated,
      },
    });
  } catch (err) {
    console.error(
      "[admin.controller] completeWithdrawalForMerchantHandler error:",
      err,
    );
    return res.status(500).json({
      ok: false,
      error: {
        message:
          "Withdrawal tamamlanırken bir hata oluştu",
      },
    });
  }
};
