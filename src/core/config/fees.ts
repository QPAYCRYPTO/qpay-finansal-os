// src/core/config/fees.ts

import type { RegionId } from "./regions";
import type { PlanId } from "./plans";
import type { AssetCode } from "./assets";
import type { TxType } from "./txTypes";

export type FeeScopeRegion = RegionId | "GLOBAL";
export type FeeScopePlan = PlanId | "ANY_PLAN";
export type FeeScopeAsset = AssetCode | "ANY_ASSET";

export type FeeAppliesTo = "PAYMENT_IN" | "WITHDRAWAL_OUT" | "REFUND_OUT";

export interface FeeRule {
  id: string;
  region: FeeScopeRegion;
  plan: FeeScopePlan;
  asset: FeeScopeAsset;
  appliesTo: FeeAppliesTo;
  percentageBps: number; // 1% = 100 bps
  minFeeUsd?: number; // opsiyonel min fee
  isActive: boolean;
  sortOrder: number;
}

/**
 * Admin panelde:
 * - Yeni bölge ekleme
 * - Bölgeye özel fee override etme
 * - Asset bazlı fee belirleme
 * hepsi bu modelle mümkün.
 */

export const FEE_RULES: FeeRule[] = [
  //
  // GLOBAL DEFAULT (Starter)
  //
  {
    id: "global-starter-payment",
    region: "GLOBAL",
    plan: "starter",
    asset: "ANY_ASSET",
    appliesTo: "PAYMENT_IN",
    percentageBps: 80, // 0.80%
    minFeeUsd: 0.5,
    isActive: true,
    sortOrder: 10,
  },
  {
    id: "global-starter-withdrawal",
    region: "GLOBAL",
    plan: "starter",
    asset: "ANY_ASSET",
    appliesTo: "WITHDRAWAL_OUT",
    percentageBps: 30, // 0.30%
    minFeeUsd: 1,
    isActive: true,
    sortOrder: 11,
  },

  //
  // PRO DEFAULT
  //
  {
    id: "global-pro-payment",
    region: "GLOBAL",
    plan: "pro",
    asset: "ANY_ASSET",
    appliesTo: "PAYMENT_IN",
    percentageBps: 60, // 0.60%
    minFeeUsd: 0.4,
    isActive: true,
    sortOrder: 20,
  },
  {
    id: "global-pro-withdrawal",
    region: "GLOBAL",
    plan: "pro",
    asset: "ANY_ASSET",
    appliesTo: "WITHDRAWAL_OUT",
    percentageBps: 25, // 0.25%
    minFeeUsd: 0.8,
    isActive: true,
    sortOrder: 21,
  },

  //
  // ENTERPRISE DEFAULT
  //
  {
    id: "global-enterprise-payment",
    region: "GLOBAL",
    plan: "enterprise",
    asset: "ANY_ASSET",
    appliesTo: "PAYMENT_IN",
    percentageBps: 40, // 0.40%
    minFeeUsd: 0.25,
    isActive: true,
    sortOrder: 30,
  },
  {
    id: "global-enterprise-withdrawal",
    region: "GLOBAL",
    plan: "enterprise",
    asset: "ANY_ASSET",
    appliesTo: "WITHDRAWAL_OUT",
    percentageBps: 20, // 0.20%
    minFeeUsd: 0.5,
    isActive: true,
    sortOrder: 31,
  },

  //
  // ÖRNEK: YÜKSEK HACİM PAZAR OVERRIDE (UAE / KSA / QATAR)
  //
  {
    id: "uae-pro-payment",
    region: "UAE",
    plan: "pro",
    asset: "ANY_ASSET",
    appliesTo: "PAYMENT_IN",
    percentageBps: 55, // %0.55
    minFeeUsd: 0.4,
    isActive: true,
    sortOrder: 40,
  },
  {
    id: "ksa-pro-payment",
    region: "KSA",
    plan: "pro",
    asset: "ANY_ASSET",
    appliesTo: "PAYMENT_IN",
    percentageBps: 55,
    minFeeUsd: 0.4,
    isActive: true,
    sortOrder: 41,
  },
  {
    id: "qatar-pro-payment",
    region: "QATAR",
    plan: "pro",
    asset: "ANY_ASSET",
    appliesTo: "PAYMENT_IN",
    percentageBps: 55,
    minFeeUsd: 0.4,
    isActive: true,
    sortOrder: 42,
  },

  //
  // ÖRNEK: TÜRKİYE / BREZİLYA düşük fee + düşük ticket size
  //
  {
    id: "tr-starter-payment",
    region: "TR",
    plan: "starter",
    asset: "ANY_ASSET",
    appliesTo: "PAYMENT_IN",
    percentageBps: 75, // %0.75
    minFeeUsd: 0.3,
    isActive: true,
    sortOrder: 50,
  },
  {
    id: "br-starter-payment",
    region: "BR",
    plan: "starter",
    asset: "ANY_ASSET",
    appliesTo: "PAYMENT_IN",
    percentageBps: 75,
    minFeeUsd: 0.3,
    isActive: true,
    sortOrder: 51,
  },

  //
  // ÖRNEK: Asset bazlı override (USDT_TRON daha ucuz)
  //
  {
    id: "global-pro-payment-usdt-tron",
    region: "GLOBAL",
    plan: "pro",
    asset: "USDT_TRON",
    appliesTo: "PAYMENT_IN",
    percentageBps: 50, // %0.50
    minFeeUsd: 0.3,
    isActive: true,
    sortOrder: 60,
  },
];
