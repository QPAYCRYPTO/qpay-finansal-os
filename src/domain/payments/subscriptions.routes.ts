// src/domain/payments/subscriptions.routes.ts

import { Router } from "express";
import { authMerchant } from "../../middleware/auth";
import {
  listSubscriptions,
  getSubscriptionDetail,
} from "./subscriptions.controller";

const router = Router();

/**
 * Merchant Subscriptions Endpoints (faz-3)
 *
 * Base:
 *  - GET /api/merchant/subscriptions
 *  - GET /api/merchant/subscriptions/:id
 */

router.get(
  "/api/merchant/subscriptions",
  authMerchant,
  listSubscriptions
);

router.get(
  "/api/merchant/subscriptions/:id",
  authMerchant,
  getSubscriptionDetail
);

export default router;
