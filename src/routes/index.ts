// src/routes/index.ts
import { Router } from "express";

import healthRouter from "./health";
import metaRouter from "./meta";
import checkoutRouter from "./checkout.routes";
import debugRouter from "./debug";

import merchantRoutes from "../domain/merchant/merchant.routes";
import paymentsRoutes from "../domain/payments/payments.routes";
import subscriptionsRoutes from "../domain/payments/subscriptions.routes";
import invoicesRoutes from "../domain/payments/invoices.routes";
import ledgerRoutes from "../domain/ledger/ledger.routes";
import treasuryRoutes from "../domain/treasury/treasury.routes";

// Admin OS withdrawals
import { registerAdminRoutes } from "../domain/admin/admin.routes";

// 👇 Policy domain (MerchantPolicy)
import policyRoutes from "../domain/policy/policy.routes";

const router = Router();

/**
 * Core routes
 */
router.use(healthRouter);
router.use(metaRouter);
router.use(checkoutRouter);
router.use(debugRouter);

/**
 * Merchant OS
 */
router.use(merchantRoutes);

/**
 * Payments / Invoices / Subscriptions
 */
router.use(paymentsRoutes);
router.use(invoicesRoutes);
router.use(subscriptionsRoutes);

/**
 * Ledger / Treasury
 */
router.use(ledgerRoutes);
router.use(treasuryRoutes);

/**
 * Policy (MerchantPolicy)
 */
router.use(policyRoutes);

/**
 * Admin OS
 */
registerAdminRoutes(router);

export { router as rootRouter };
