// src/routes/checkout.routes.ts
import { Router } from "express";
import { authMerchant } from "../middleware/auth";
import {
  createCheckout,
  listCheckoutsForMerchant,
} from "../core/checkout/checkout.service";

const router = Router();

/** amountAtomic için normalize helper */
function normalizeAtomic(
  value: string | number | bigint,
  fieldName = "amountAtomic",
): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error(`${fieldName} must be a finite number`);
    }
    return BigInt(Math.trunc(value));
  }
  // string
  return BigInt(value);
}

/** BigInt alanlarını JSON için güvenli hale getir (string'e çevir) */
function serializeBigInt<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, v) =>
      typeof v === "bigint" ? v.toString() : v,
    ),
  );
}

/**
 * POST /api/checkout
 *
 * Globalde:
 *   app.use("/api", rootRouter)
 * olduğu için buradaki path "/checkout".
 *
 * Auth:
 *   - merchantId body'den değil, auth middleware'den alınır.
 */
router.post("/checkout", authMerchant, async (req, res) => {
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
      amountAtomic,
      assetCode,
      currency,
      chainCode,
      expiresAt,
      metadata,
    } = req.body || {};

    if (!amountAtomic || !assetCode) {
      return res.status(400).json({
        ok: false,
        error: {
          message: "amountAtomic ve assetCode alanları zorunludur",
        },
      });
    }

    const normalizedAmount = normalizeAtomic(
      amountAtomic,
      "amountAtomic",
    );

    const checkout = await createCheckout({
      merchantId,
      amountAtomic: normalizedAmount,
      assetCode,
      currency,
      chainCode,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
      metadata,
    } as any);

    const safeCheckout = serializeBigInt(checkout);

    return res.json({
      ok: true,
      data: {
        checkout: safeCheckout,
      },
    });
  } catch (err: any) {
    console.error("[checkout.routes] POST /checkout error:", err);
    return res.status(500).json({
      ok: false,
      error: {
        message: "Checkout oluşturulurken bir hata oluştu",
      },
    });
  }
});

/**
 * GET /api/merchant/checkouts
 *
 * Auth'tan gelen merchantId için checkout listesi döner.
 * Query:
 *  - limit?: number (default 50, max 100)
 */
router.get(
  "/merchant/checkouts",
  authMerchant,
  async (req, res) => {
    try {
      const anyReq = req as any;
      const merchantId: string | undefined = anyReq.merchant?.id;

      if (!merchantId) {
        return res.status(401).json({
          ok: false,
          error: { message: "Merchant kimliği bulunamadı" },
        });
      }

      const { limit } = req.query as { limit?: string };
      const parsedLimit = Number.parseInt(limit || "50", 10);
      const take = Math.min(
        Math.max(Number.isFinite(parsedLimit) ? parsedLimit : 50, 1),
        100,
      );

      const items = await listCheckoutsForMerchant(merchantId, take);
      const safeItems = serializeBigInt(items);

      return res.json({
        ok: true,
        data: {
          items: safeItems,
          total: safeItems.length,
        },
      });
    } catch (err) {
      console.error(
        "[checkout.routes] GET /merchant/checkouts error:",
        err,
      );
      return res.status(500).json({
        ok: false,
        error: {
          message: "Checkout listesi alınırken bir hata oluştu",
        },
      });
    }
  },
);

export default router;
