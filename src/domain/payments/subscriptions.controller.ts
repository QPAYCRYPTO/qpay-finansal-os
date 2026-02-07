// src/domain/payments/subscriptions.controller.ts

import type { Request, Response } from "express";
import {
  listSubscriptionsForMerchant,
  getSubscriptionDetailForMerchant,
  type SubscriptionListFilters,
} from "./subscriptions.service";

/**
 * BigInt -> string serialize helper
 * (payments.controller'daki pattern'in aynısı)
 */
function serializeBigInt<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, v) =>
      typeof v === "bigint" ? v.toString() : v
    )
  );
}

/**
 * GET /api/merchant/subscriptions
 *
 * Query:
 *  - status?: string
 *  - limit?: number
 */
export const listSubscriptions = async (req: Request, res: Response) => {
  try {
    const anyReq = req as any;
    const merchantId: string | undefined = anyReq.merchant?.id;

    if (!merchantId) {
      return res.status(401).json({
        ok: false,
        error: { message: "Merchant kimliği bulunamadı" },
      });
    }

    const { status, limit } = req.query as {
      status?: string;
      limit?: string;
    };

    const filters: SubscriptionListFilters = {};

    if (status) {
      filters.status = status;
    }

    if (limit) {
      const parsed = Number.parseInt(limit, 10);
      if (!Number.isNaN(parsed)) {
        filters.limit = parsed;
      }
    }

    const { items, total } = await listSubscriptionsForMerchant(
      merchantId,
      filters
    );

    const safe = serializeBigInt({ items, total });

    return res.json({
      ok: true,
      data: safe,
    });
  } catch (err) {
    console.error("[subscriptions.controller] listSubscriptions error:", err);

    const message =
      err instanceof Error
        ? err.message || "Subscriptions listesi alınırken bir hata oluştu"
        : "Subscriptions listesi alınırken bir hata oluştu";

    return res.status(500).json({
      ok: false,
      error: {
        message,
      },
    });
  }
};

/**
 * GET /api/merchant/subscriptions/:id
 *
 * Tekil subscription detayı + customer LTV
 */
export const getSubscriptionDetail = async (req: Request, res: Response) => {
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
        error: { message: "id zorunludur" },
      });
    }

    const detail = await getSubscriptionDetailForMerchant(merchantId, id);

    if (!detail) {
      return res.status(404).json({
        ok: false,
        error: { message: "Subscription bulunamadı" },
      });
    }

    const safe = serializeBigInt(detail);

    return res.json({
      ok: true,
      data: safe,
    });
  } catch (err) {
    console.error(
      "[subscriptions.controller] getSubscriptionDetail error:",
      err
    );

    const message =
      err instanceof Error
        ? err.message || "Subscription detayı alınırken bir hata oluştu"
        : "Subscription detayı alınırken bir hata oluştu";

    return res.status(500).json({
      ok: false,
      error: {
        message,
      },
    });
  }
};
