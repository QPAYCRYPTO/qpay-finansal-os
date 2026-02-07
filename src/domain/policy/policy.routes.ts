// src/domain/policy/policy.routes.ts

import { Router } from "express";
import { authAdmin } from "../../middleware/auth";
import {
  getMerchantPolicyHandler,
  upsertMerchantPolicyHandler,
} from "./policy.controller";

const policyRouter = Router();

/**
 * Admin OS – Merchant Policy endpoints
 *
 * GET  /api/admin/merchants/:merchantId/policy
 * PUT  /api/admin/merchants/:merchantId/policy
 */
policyRouter.get(
  "/admin/merchants/:merchantId/policy",
  authAdmin,
  getMerchantPolicyHandler,
);

policyRouter.put(
  "/admin/merchants/:merchantId/policy",
  authAdmin,
  upsertMerchantPolicyHandler,
);

export default policyRouter;
