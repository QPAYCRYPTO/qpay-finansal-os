// src/domain/payments/payments.routes.ts
import { Router } from "express";
import {
  listPayments,
  getPaymentById,
  listSubscriptions,
  getSubscriptionById,
  markCheckoutPaidHandler,
} from "./payments.controller";
import { authMerchant } from "../../middleware/auth";

const router = Router();

/**
 * GET /api/merchant/payments
 *
 * Buradaki path:
 *   "/merchant/payments"
 *
 * Global:
 *   app.use("/api", rootRouter)
 *
 * Dış endpoint:
 *   GET /api/merchant/payments
 */
router.get("/merchant/payments", authMerchant, listPayments);

/**
 * GET /api/merchant/payments/:id
 * - Tekil payment detayı
 */
router.get("/merchant/payments/:id", authMerchant, getPaymentById);

/**
 * POST /api/merchant/checkouts/:id/mark-paid
 * - DEV: checkout → payment + ledger
 */
router.post(
  "/merchant/checkouts/:id/mark-paid",
  authMerchant,
  markCheckoutPaidHandler,
);

/**
 * GET /api/merchant/subscriptions
 * - Query: status, limit
 */
router.get(
  "/merchant/subscriptions",
  authMerchant,
  listSubscriptions,
);

/**
 * GET /api/merchant/subscriptions/:id
 * - Tekil subscription detayı
 */
router.get(
  "/merchant/subscriptions/:id",
  authMerchant,
  getSubscriptionById,
);

export default router;
