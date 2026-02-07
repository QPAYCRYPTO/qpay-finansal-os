// src/domain/ledger/ledger.controller.ts

import type { Request, Response } from "express";
import { listMerchantLedger } from "./ledger.service";
import type { LedgerSide } from "./ledger.types";

/** BigInt alanlarını JSON için güvenli hale getir (string'e çevir) */
function serializeBigInt<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, v) =>
      typeof v === "bigint" ? v.toString() : v,
    ),
  );
}

const ALLOWED_SIDES: LedgerSide[] = ["debit", "credit"];

/**
 * GET /api/merchant/ledger
 *
 * Query:
 *  - paymentId?: string
 *  - vaultId?: string
 *  - assetCode?: string
 *  - txType?: string
 *  - account?: string
 *  - side?: "debit" | "credit"
 *  - createdFrom?: ISO string
 *  - createdTo?: ISO string
 *  - limit?: number (default 50, max 100)
 *
 * Faz-3:
 *  - merchantId auth middleware'den gelir (req.merchant.id)
 */
export const listLedgerEntries = async (req: Request, res: Response) => {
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
      paymentId,
      vaultId,
      assetCode,
      txType,
      account,
      side,
      createdFrom,
      createdTo,
      limit,
    } = req.query as {
      paymentId?: string;
      vaultId?: string;
      assetCode?: string;
      txType?: string;
      account?: string;
      side?: string;
      createdFrom?: string;
      createdTo?: string;
      limit?: string;
    };

    let parsedSide: LedgerSide | undefined;
    if (side) {
      if (!ALLOWED_SIDES.includes(side as LedgerSide)) {
        return res.status(400).json({
          ok: false,
          error: {
            message: `Geçersiz side parametresi: ${side}`,
          },
        });
      }
      parsedSide = side as LedgerSide;
    }

    let fromDate: Date | undefined;
    let toDate: Date | undefined;

    if (createdFrom) {
      const d = new Date(createdFrom);
      if (!Number.isNaN(d.getTime())) {
        fromDate = d;
      }
    }

    if (createdTo) {
      const d = new Date(createdTo);
      if (!Number.isNaN(d.getTime())) {
        toDate = d;
      }
    }

    const parsedLimit = Number.parseInt(limit || "50", 10);
    const safeLimit = Math.min(
      Math.max(Number.isFinite(parsedLimit) ? parsedLimit : 50, 1),
      100,
    );

    const { items, total } = await listMerchantLedger({
      merchantId,
      paymentId,
      vaultId,
      assetCode,
      txType,
      account,
      side: parsedSide,
      createdFrom: fromDate,
      createdTo: toDate,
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
    console.error("[ledger.controller] listLedgerEntries error:", err);
    return res.status(500).json({
      ok: false,
      error: {
        message: "Ledger kayıtları alınırken bir hata oluştu",
      },
    });
  }
};
