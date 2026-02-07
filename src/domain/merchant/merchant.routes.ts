// src/domain/merchant/merchant.routes.ts
import { Router } from "express";
import { authOptional } from "../../middleware/auth";
import {
  // API keys
  getApiKeysForCurrentMerchant,
  createApiKeyForCurrentMerchantHandler,
  deleteApiKeyForCurrentMerchantHandler,
  // Webhooks
  getWebhooksForCurrentMerchant,
  createWebhookForCurrentMerchantHandler,
  updateWebhookForCurrentMerchantHandler,
  deleteWebhookForCurrentMerchantHandler,
  // Dashboard metrics
  getDashboardMetricsForCurrentMerchant,
} from "./merchant.controller";

// ✅ Customers handlers artık customers.controller.ts içinden gelecek
import {
  listCustomersForCurrentMerchant,
  getCustomerDetailForCurrentMerchant,
  listCustomerInvoicesForCurrentMerchant,
  listCustomerSubscriptionsForCurrentMerchant,
} from "./customers.controller";

const router = Router();

// ---------------------------------------------------------------------------
// Merchant OS – Base: /api/merchant
//
// server.ts tarafında genelde şöyle bir kullanım var:
//   app.use("/api", rootRouter)
//
// Bu yüzden BU dosyada path'lerin başında tekrar /api YAZMIYORUZ.
// Örneğin:
//   router.get("/merchant/apikeys", ...)  →  dışarıdan çağrı: GET /api/merchant/apikeys
// ---------------------------------------------------------------------------

// ------------------------ API KEYS ------------------------

// API key listesi
router.get(
  "/merchant/apikeys",
  authOptional,
  getApiKeysForCurrentMerchant,
);

// Yeni API key oluşturma
router.post(
  "/merchant/apikeys",
  authOptional,
  createApiKeyForCurrentMerchantHandler,
);

// API key silme (hard delete)
router.delete(
  "/merchant/apikeys/:id",
  authOptional,
  deleteApiKeyForCurrentMerchantHandler,
);

// ------------------------ WEBHOOKS ------------------------

// Webhook listesi
router.get(
  "/merchant/webhooks",
  authOptional,
  getWebhooksForCurrentMerchant,
);

// Yeni webhook oluşturma
router.post(
  "/merchant/webhooks",
  authOptional,
  createWebhookForCurrentMerchantHandler,
);

// Webhook güncelleme
router.patch(
  "/merchant/webhooks/:id",
  authOptional,
  updateWebhookForCurrentMerchantHandler,
);

// Webhook silme
router.delete(
  "/merchant/webhooks/:id",
  authOptional,
  deleteWebhookForCurrentMerchantHandler,
);

// ------------------------ CUSTOMERS ------------------------

// Customer listesi (pagination + filtreler)
router.get(
  "/merchant/customers",
  authOptional,
  listCustomersForCurrentMerchant,
);

// Tekil customer detayı (summary + invoices + payments + subscriptions)
router.get(
  "/merchant/customers/:id",
  authOptional,
  getCustomerDetailForCurrentMerchant,
);

// ✅ Customer invoices list
router.get(
  "/merchant/customers/:id/invoices",
  authOptional,
  listCustomerInvoicesForCurrentMerchant,
);

// ✅ Customer subscriptions list
router.get(
  "/merchant/customers/:id/subscriptions",
  authOptional,
  listCustomerSubscriptionsForCurrentMerchant,
);

// ------------------------ DASHBOARD METRICS ------------------------
//
// GET /api/merchant/dashboard/metrics
// Faz-3: Şimdilik TEST_MERCHANT_ID ile çalışıyor.
// İleride auth middleware (authMerchant) devreye girdiğinde
// req.merchant.id üzerinden gerçek merchant'a bağlanacak.
router.get(
  "/merchant/dashboard/metrics",
  authOptional,
  getDashboardMetricsForCurrentMerchant,
);

export default router;
