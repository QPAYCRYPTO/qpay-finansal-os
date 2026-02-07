import type { Request, Response } from "express";
import {
  listApiKeysForMerchant,
  createApiKeyForMerchant,
  deleteApiKeyForMerchant,
} from "./apikeys.service";
import {
  listWebhooksForMerchant,
  createWebhookForMerchant,
  updateWebhookForMerchant,
  deleteWebhookForMerchant,
} from "./webhooks.service";
import { getMerchantDashboardMetrics } from "./metrics.service";

// FAZ-3: auth henüz yok, test merchant sabit.
// İleride auth middleware'den (req.merchant.id) gelecek.
const TEST_MERCHANT_ID = "test-merchant-1";

/* ------------------------------------------------------------------ */
/*  Shared BigInt serializer                                          */
/* ------------------------------------------------------------------ */

function serializeBigInt<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, v) => (typeof v === "bigint" ? v.toString() : v))
  );
}

/* ------------------------------------------------------------------ */
/*  API KEYS                                                          */
/* ------------------------------------------------------------------ */

export const getApiKeysForCurrentMerchant = async (_req: Request, res: Response) => {
  try {
    const merchantId = TEST_MERCHANT_ID;

    const items = await listApiKeysForMerchant(merchantId);

    return res.json({
      ok: true,
      data: {
        items,
        total: items.length,
      },
    });
  } catch (err) {
    console.error("[merchant.controller] getApiKeys error:", err);
    return res.status(500).json({
      ok: false,
      error: { message: "API key listesi alınırken bir hata oluştu" },
    });
  }
};

export const createApiKeyForCurrentMerchantHandler = async (req: Request, res: Response) => {
  try {
    const merchantId = TEST_MERCHANT_ID;
    const { name, scopes } = (req.body || {}) as { name?: string; scopes?: string[] };

    const { apiKey, plainKey } = await createApiKeyForMerchant({
      merchantId,
      name,
      scopes,
    });

    return res.status(201).json({
      ok: true,
      data: {
        apiKey,
        plainKey,
      },
    });
  } catch (err) {
    console.error("[merchant.controller] createApiKey error:", err);
    return res.status(500).json({
      ok: false,
      error: { message: "API key oluşturulurken bir hata oluştu" },
    });
  }
};

export const deleteApiKeyForCurrentMerchantHandler = async (req: Request, res: Response) => {
  try {
    const merchantId = TEST_MERCHANT_ID;
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        ok: false,
        error: { message: "id zorunludur" },
      });
    }

    const result = await deleteApiKeyForMerchant(merchantId, id);

    return res.json({
      ok: true,
      data: result,
    });
  } catch (err) {
    console.error("[merchant.controller] deleteApiKey error:", err);
    return res.status(500).json({
      ok: false,
      error: { message: "API key silinirken bir hata oluştu" },
    });
  }
};

/* ------------------------------------------------------------------ */
/*  WEBHOOKS                                                          */
/* ------------------------------------------------------------------ */

export const getWebhooksForCurrentMerchant = async (_req: Request, res: Response) => {
  try {
    const merchantId = TEST_MERCHANT_ID;

    const { items, total } = await listWebhooksForMerchant(merchantId);

    return res.json({
      ok: true,
      data: {
        items,
        total,
      },
    });
  } catch (err) {
    console.error("[merchant.controller] getWebhooks error:", err);
    return res.status(500).json({
      ok: false,
      error: { message: "Webhook listesi alınırken bir hata oluştu" },
    });
  }
};

export const createWebhookForCurrentMerchantHandler = async (req: Request, res: Response) => {
  try {
    const merchantId = TEST_MERCHANT_ID;
    const { url, events, secret } = (req.body || {}) as {
      url?: string;
      events?: string[] | string;
      secret?: string;
    };

    const normalizedEvents = Array.isArray(events)
      ? events
      : typeof events === "string"
      ? events.split(",").map((e) => e.trim()).filter(Boolean)
      : [];

    const webhook = await createWebhookForMerchant({
      merchantId,
      url: url || "",
      events: normalizedEvents,
      secret,
    });

    return res.status(201).json({
      ok: true,
      data: {
        webhook,
      },
    });
  } catch (err) {
    console.error("[merchant.controller] createWebhook error:", err);
    return res.status(500).json({
      ok: false,
      error: { message: "Webhook oluşturulurken bir hata oluştu" },
    });
  }
};

export const updateWebhookForCurrentMerchantHandler = async (req: Request, res: Response) => {
  try {
    const merchantId = TEST_MERCHANT_ID;
    const { id } = req.params;
    const { url, events, rotateSecret } = (req.body || {}) as {
      url?: string;
      events?: string[] | string;
      rotateSecret?: boolean;
    };

    if (!id) {
      return res.status(400).json({
        ok: false,
        error: { message: "id zorunludur" },
      });
    }

    const normalizedEvents =
      events == null
        ? undefined
        : Array.isArray(events)
        ? events
        : events.split(",").map((e) => e.trim()).filter(Boolean);

    const updated = await updateWebhookForMerchant({
      merchantId,
      webhookId: id,
      url,
      events: normalizedEvents,
      rotateSecret: Boolean(rotateSecret),
    });

    if (!updated) {
      return res.status(404).json({
        ok: false,
        error: { message: "Webhook bulunamadı" },
      });
    }

    return res.json({
      ok: true,
      data: {
        webhook: updated,
      },
    });
  } catch (err) {
    console.error("[merchant.controller] updateWebhook error:", err);
    return res.status(500).json({
      ok: false,
      error: { message: "Webhook güncellenirken bir hata oluştu" },
    });
  }
};

export const deleteWebhookForCurrentMerchantHandler = async (req: Request, res: Response) => {
  try {
    const merchantId = TEST_MERCHANT_ID;
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        ok: false,
        error: { message: "id zorunludur" },
      });
    }

    const { deletedCount } = await deleteWebhookForMerchant(merchantId, id);

    if (deletedCount === 0) {
      return res.status(404).json({
        ok: false,
        error: { message: "Webhook bulunamadı" },
      });
    }

    return res.json({
      ok: true,
      data: {
        deleted: true,
      },
    });
  } catch (err) {
    console.error("[merchant.controller] deleteWebhook error:", err);
    return res.status(500).json({
      ok: false,
      error: { message: "Webhook silinirken bir hata oluştu" },
    });
  }
};

/* ------------------------------------------------------------------ */
/*  DASHBOARD METRICS                                                 */
/* ------------------------------------------------------------------ */

export const getDashboardMetricsForCurrentMerchant = async (_req: Request, res: Response) => {
  try {
    const merchantId = TEST_MERCHANT_ID;

    const metrics = await getMerchantDashboardMetrics({ merchantId });

    const safeMetrics = serializeBigInt(metrics);

    return res.json({
      ok: true,
      data: safeMetrics,
    });
  } catch (err) {
    console.error("[merchant.controller] getDashboardMetrics error:", err);
    return res.status(500).json({
      ok: false,
      error: { message: "Dashboard metrikleri alınırken bir hata oluştu" },
    });
  }
};
