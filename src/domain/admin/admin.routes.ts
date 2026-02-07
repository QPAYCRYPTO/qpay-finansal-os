// src/domain/admin/admin.routes.ts
import type { Router } from "express";
import { authAdmin } from "../../middleware/auth";
import {
  listAllWithdrawalsForAdmin,
  listMerchantWithdrawalsForAdmin,
  approveWithdrawalForMerchantHandler,
  rejectWithdrawalForMerchantHandler,
  completeWithdrawalForMerchantHandler,
} from "./admin.controller";

// 👇 yeni eklenen controller import'u
import {
  adminListMerchantsHandler,
  adminCreateMerchantHandler,
  adminGetMerchantDetailHandler,
  adminGetMerchantConfigHandler,
  adminUpdateMerchantConfigHandler,
} from "./admin.merchant.controller";

/**
 * Admin OS API route'larını ana router'a kaydeder.
 *
 * Not:
 *  - Dışarıda /api prefix'i verildiğini varsayıyoruz.
 */
export function registerAdminRoutes(router: Router) {

  /* ------------------------------------------------------------------------ */
  /*  Merchant Onboarding & Config Routes                                     */
  /* ------------------------------------------------------------------------ */

  // Merchant list
  router.get(
    "/admin/merchants",
    authAdmin,
    adminListMerchantsHandler,
  );

  // Merchant create (onboarding)
  router.post(
    "/admin/merchants",
    authAdmin,
    adminCreateMerchantHandler,
  );

  // Merchant detail (including settings)
  router.get(
    "/admin/merchants/:merchantId",
    authAdmin,
    adminGetMerchantDetailHandler,
  );

  // Merchant config read
  router.get(
    "/admin/merchants/:merchantId/config",
    authAdmin,
    adminGetMerchantConfigHandler,
  );

  // Merchant config update
  router.put(
    "/admin/merchants/:merchantId/config",
    authAdmin,
    adminUpdateMerchantConfigHandler,
  );

  /* ------------------------------------------------------------------------ */
  /*  ExistING Withdrawal Routes (TOUCHLESS)                                  */
  /* ------------------------------------------------------------------------ */

  // 👇 GLOBAL withdrawal listesi (tüm merchant'lar)
  router.get(
    "/admin/withdrawals",
    authAdmin,
    listAllWithdrawalsForAdmin,
  );

  // Merchant bazlı withdrawal listesi
  router.get(
    "/admin/merchants/:merchantId/withdrawals",
    authAdmin,
    listMerchantWithdrawalsForAdmin,
  );

  // Withdrawal onaylama
  router.post(
    "/admin/merchants/:merchantId/withdrawals/:withdrawalId/approve",
    authAdmin,
    approveWithdrawalForMerchantHandler,
  );

  // Withdrawal reddetme
  router.post(
    "/admin/merchants/:merchantId/withdrawals/:withdrawalId/reject",
    authAdmin,
    rejectWithdrawalForMerchantHandler,
  );

  // Withdrawal completion (vault & ledger update)
  router.post(
    "/admin/merchants/:merchantId/withdrawals/:withdrawalId/complete",
    authAdmin,
    completeWithdrawalForMerchantHandler,
  );
}
