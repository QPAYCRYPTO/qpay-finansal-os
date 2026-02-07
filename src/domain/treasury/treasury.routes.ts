// src/domain/treasury/treasury.routes.ts
import { Router } from "express";
import { authMerchant } from "../../middleware/auth";
import {
  listVaults,
  getVaultById,
  // 🔹 EKLENDİ:
  createWithdrawalForCurrentMerchantHandler,
  listWithdrawalsForCurrentMerchantHandler,
} from "./treasury.controller";

const router = Router();

/**
 * Merchant Treasury Route'ları
 *
 * Global:
 *   app.use("/api", rootRouter)
 *   rootRouter.use(treasuryRouter)
 *
 * Dış endpoint'ler:
 *   GET /api/merchant/treasury/vaults
 *   GET /api/merchant/treasury/vaults/:id
 *   POST /api/merchant/treasury/withdraw        // 🔹 EKLENDİ
 *   GET /api/merchant/treasury/withdrawals      // 🔹 EKLENDİ
 */

router.get(
  "/merchant/treasury/vaults",
  authMerchant,
  listVaults,
);

router.get(
  "/merchant/treasury/vaults/:id",
  authMerchant,
  getVaultById,
);

// -------------------------------------------------------
// 🪙 WITHDRAWALS – Merchant çekim talepleri
// -------------------------------------------------------

router.post(
  "/merchant/treasury/withdraw",
  authMerchant,
  createWithdrawalForCurrentMerchantHandler,
);

router.get(
  "/merchant/treasury/withdrawals",
  authMerchant,
  listWithdrawalsForCurrentMerchantHandler,
);

export default router;
