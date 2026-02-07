// src/domain/payments/payments.controller.ts
import type { Request, Response } from "express";
import { prisma } from "../../core/db/prismaClient";
import type { PaymentStatus } from "./payments.types";
import {
  listMerchantSubscriptions,
  getMerchantSubscriptionById,
} from "./subscriptions.service";
import { markCheckoutPaid } from "../../core/checkout/checkout.service";

/** İzin verilen payment status seti – schema + domain ile uyumlu */
const ALLOWED_PAYMENT_STATUSES: PaymentStatus[] = [
  "detected",
  "pending",
  "confirmed",
  "settled",
  "failed",
];

/** İzin verilen subscription status seti – schema ile uyumlu (active, paused, cancelled, expired) */
const ALLOWED_SUBSCRIPTION_STATUSES = [
  "active",
  "paused",
  "cancelled",
  "expired",
] as const;
type SubscriptionStatus = (typeof ALLOWED_SUBSCRIPTION_STATUSES)[number];

/** BigInt alanlarını JSON için güvenli hale getir (string'e çevir) */
function serializeBigInt<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, v) =>
      typeof v === "bigint" ? v.toString() : v,
    ),
  );
}

/** totalAtomic / amountAtomic için normalize helper */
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

/**
 * GET /api/merchant/payments
 * Basit liste endpoint'i (faz-3)
 *
 * Query parametreleri:
 * - status (opsiyonel)      → "detected","pending","confirmed","settled","failed"
 * - limit  (opsiyonel)      → default 50, max 100
 *
 * Faz-3 (YENİ):
 *  - customerId (opsiyonel) → Payment.customerId
 *  - invoiceId  (opsiyonel) → Payment.invoiceId
 *  - asset      (opsiyonel) → Payment.assetCode
 *  - chain      (opsiyonel) → Payment.chainCode
 *
 *  - merchantId auth middleware'den gelir (req.merchant.id)
 */
const listPayments = async (req: Request, res: Response) => {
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
      status,
      limit,
      customerId,
      invoiceId,
      asset,
      chain,
    } = req.query as {
      status?: string;
      limit?: string;
      customerId?: string;
      invoiceId?: string;
      asset?: string;
      chain?: string;
    };

    // status varsa valid mi kontrol et
    let statusFilter: PaymentStatus | undefined;
    if (status) {
      if (!ALLOWED_PAYMENT_STATUSES.includes(status as PaymentStatus)) {
        return res.status(400).json({
          ok: false,
          error: {
            message: `Geçersiz payment status: ${status}`,
          },
        });
      }
      statusFilter = status as PaymentStatus;
    }

    const parsedLimit = Number.parseInt(limit || "50", 10);
    const take = Math.min(
      Math.max(Number.isFinite(parsedLimit) ? parsedLimit : 50, 1),
      100,
    );

    const where: Record<string, unknown> = {
      merchantId,
    };

    if (statusFilter) where.status = statusFilter;
    if (customerId) where.customerId = customerId;
    if (invoiceId) where.invoiceId = invoiceId;
    if (asset) where.assetCode = asset;
    if (chain) where.chainCode = chain;

    const [items, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take,
      }),
      prisma.payment.count({ where }),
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
    console.error("[payments.controller] listPayments error:", err);
    return res.status(500).json({
      ok: false,
      error: {
        message: "Payments listesi alınırken bir hata oluştu",
      },
    });
  }
};

/**
 * GET /api/merchant/payments/:id
 * Tekil payment detay endpoint'i (faz-3)
 *
 * Faz-3:
 *  - Sadece ilgili merchant'ın payment'ını görür
 */
const getPaymentById = async (req: Request, res: Response) => {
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

    const payment = await prisma.payment.findFirst({
      where: {
        id,
        merchantId,
      },
    });

    if (!payment) {
      return res.status(404).json({
        ok: false,
        error: { message: "Payment bulunamadı" },
      });
    }

    const safePayment = serializeBigInt(payment);

    return res.json({
      ok: true,
      data: {
        payment: safePayment,
      },
    });
  } catch (err) {
    console.error("[payments.controller] getPaymentById error:", err);
    return res.status(500).json({
      ok: false,
      error: {
        message: "Payment detayı alınırken bir hata oluştu",
      },
    });
  }
};

/* ------------------------------------------------------------------ */
/*  CHECKOUT → PAYMENT + LEDGER (DEV HELPER ENDPOINT)                  */
/* ------------------------------------------------------------------ */

interface MarkCheckoutPaidRequestBody {
  assetCode: string;
  chainCode: string;
  amountAtomic: string | number | bigint;

  customerId?: string;
  invoiceId?: string;
  txHash?: string;
  status?: PaymentStatus;
}

/**
 * POST /api/merchant/checkouts/:id/mark-paid
 *
 * Sadece DEV / TEST amaçlı:
 *  - Checkout id üzerinden Payment + LedgerEntry oluşturur.
 *  - Gerçek chain listener yazılana kadar manuel tetikleme için kullanılır.
 *
 * Body:
 *  {
 *    "assetCode": "USDT",
 *    "chainCode": "BSC",
 *    "amountAtomic": "1000000", // 1.0 USDT (6 decimal)
 *    "customerId": "...",       // opsiyonel
 *    "invoiceId": "...",        // opsiyonel
 *    "txHash": "...",           // opsiyonel
 *    "status": "confirmed"      // opsiyonel, default confirmed
 *  }
 */
const markCheckoutPaidHandler = async (req: Request, res: Response) => {
  try {
    const anyReq = req as any;
    const merchantId: string | undefined = anyReq.merchant?.id;

    if (!merchantId) {
      return res.status(401).json({
        ok: false,
        error: { message: "Merchant kimliği bulunamadı" },
      });
    }

    const { id: checkoutId } = req.params;
    const body = req.body as MarkCheckoutPaidRequestBody;

    if (!body.assetCode || !body.chainCode || body.amountAtomic == null) {
      return res.status(400).json({
        ok: false,
        error: {
          message:
            "assetCode, chainCode ve amountAtomic alanları zorunludur",
        },
      });
    }

    const amountAtomic = normalizeAtomic(
      body.amountAtomic,
      "amountAtomic",
    );

    const result = await markCheckoutPaid({
      checkoutId,
      merchantId,
      assetCode: body.assetCode,
      chainCode: body.chainCode,
      amountAtomic,
      customerId: body.customerId ?? undefined,
      invoiceId: body.invoiceId ?? undefined,
      txHash: body.txHash ?? undefined,
      status: body.status,
      // ledgerOptions: şimdilik default: vault_operational, PAYMENT_IN, credit
    });

    const safeResult = serializeBigInt(result);

    return res.json({
      ok: true,
      data: safeResult,
    });
  } catch (err) {
    console.error(
      "[payments.controller] markCheckoutPaidHandler error:",
      err,
    );
    return res.status(500).json({
      ok: false,
      error: {
        message:
          "Checkout için payment + ledger oluşturulurken bir hata oluştu",
      },
    });
  }
};

/* ------------------------------------------------------------------ */
/*  SUBSCRIPTIONS                                                     */
/* ------------------------------------------------------------------ */

/**
 * GET /api/merchant/subscriptions
 *
 * Query:
 *  - status?: "active" | "paused" | "cancelled" | "expired"
 *  - limit?: number (default 50, max 100)
 */
const listSubscriptions = async (req: Request, res: Response) => {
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

    let statusFilter: SubscriptionStatus | undefined;
    if (status) {
      if (
        !ALLOWED_SUBSCRIPTION_STATUSES.includes(
          status as SubscriptionStatus,
        )
      ) {
        return res.status(400).json({
          ok: false,
          error: {
            message: `Geçersiz subscription status: ${status}`,
          },
        });
      }
      statusFilter = status as SubscriptionStatus;
    }

    const parsedLimit = Number.parseInt(limit || "50", 10);
    const take = Math.min(
      Math.max(Number.isFinite(parsedLimit) ? parsedLimit : 50, 1),
      100,
    );

    const { items, total } = await listMerchantSubscriptions(merchantId, {
      status: statusFilter,
      limit: take,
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
    console.error("[payments.controller] listSubscriptions error:", err);
    return res.status(500).json({
      ok: false,
      error: {
        message: "Subscriptions listesi alınırken bir hata oluştu",
      },
    });
  }
};

/**
 * GET /api/merchant/subscriptions/:id
 * Tekil subscription detayı
 */
const getSubscriptionById = async (req: Request, res: Response) => {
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

    const subscription = await getMerchantSubscriptionById(
      merchantId,
      id,
    );

    if (!subscription) {
      return res.status(404).json({
        ok: false,
        error: { message: "Subscription bulunamadı" },
      });
    }

    const safeSubscription = serializeBigInt(subscription);

    return res.json({
      ok: true,
      data: {
        subscription: safeSubscription,
      },
    });
  } catch (err) {
    console.error("[payments.controller] getSubscriptionById error:", err);
    return res.status(500).json({
      ok: false,
      error: {
        message: "Subscription detayı alınırken bir hata oluştu",
      },
    });
  }
};

export {
  listPayments,
  getPaymentById,
  markCheckoutPaidHandler,
  listSubscriptions,
  getSubscriptionById,
};
