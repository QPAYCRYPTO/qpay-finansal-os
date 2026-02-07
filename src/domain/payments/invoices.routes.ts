// src/domain/payments/invoices.routes.ts
import { Router } from "express";
import {
  listInvoices,
  getInvoiceById,
  getInvoiceWithPayments, // Invoice + payments detay
  createInvoiceHandler,
  updateInvoiceStatusHandler,
} from "./invoices.controller";
import { authMerchant } from "../../middleware/auth";

const router = Router();

/**
 * Merchant Invoices Routes
 *
 * ÖNEMLİ:
 *  server.ts içinde genelde:
 *    app.use("/api", rootRouter)
 *
 * Bu yüzden burada path'lerin başında tekrar /api YAZMIYORUZ.
 *
 * Dışarıdan görünen endpoint'ler:
 *  GET    /api/merchant/invoices
 *  GET    /api/merchant/invoices/:id
 *  GET    /api/merchant/invoices/:id/with-payments
 *  POST   /api/merchant/invoices
 *  PATCH  /api/merchant/invoices/:id/status
 */

/**
 * GET /api/merchant/invoices
 * Query:
 *  - status?    (opsiyonel)
 *  - limit?     (opsiyonel)
 *
 * Faz-3 not:
 *  - merchantId auth middleware'den gelir (req.merchant.id)
 */
router.get("/merchant/invoices", authMerchant, listInvoices);

/**
 * GET /api/merchant/invoices/:id/with-payments
 * Invoice + payments detayı
 *
 * Not: Bu route, /:id'den ÖNCE tanımlanmalı.
 */
router.get(
  "/merchant/invoices/:id/with-payments",
  authMerchant,
  getInvoiceWithPayments,
);

/**
 * GET /api/merchant/invoices/:id
 * Tekil invoice detayı
 */
router.get(
  "/merchant/invoices/:id",
  authMerchant,
  getInvoiceById,
);

/**
 * POST /api/merchant/invoices
 * Yeni invoice oluşturma
 */
router.post(
  "/merchant/invoices",
  authMerchant,
  createInvoiceHandler,
);

/**
 * PATCH /api/merchant/invoices/:id/status
 * Sadece status güncelleme
 */
router.patch(
  "/merchant/invoices/:id/status",
  authMerchant,
  updateInvoiceStatusHandler,
);

export default router;
