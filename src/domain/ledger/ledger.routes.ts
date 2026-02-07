// src/domain/ledger/ledger.routes.ts

import { Router } from "express";
import { listLedgerEntries } from "./ledger.controller";
import { authMerchant } from "../../middleware/auth";

const router = Router();

/**
 * GET /api/merchant/ledger
 *
 * Buradaki path:
 *   "/merchant/ledger"
 *
 * Globalde:
 *   app.use("/api", rootRouter)
 * olduğu için dışarıdan görünen endpoint:
 *   GET /api/merchant/ledger
 */
router.get("/merchant/ledger", authMerchant, listLedgerEntries);

export default router;
