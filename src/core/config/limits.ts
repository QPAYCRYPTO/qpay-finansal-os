// src/core/config/limits.ts

import type { PlanId } from "./plans";
import type { RegionId } from "./regions";

export interface LimitConfig {
  planId: PlanId;
  regionId: RegionId | "GLOBAL";
  key: string;
  value: number;
  unit: "per_day" | "per_month" | "per_tx";
}

export const LIMITS: LimitConfig[] = [
  // Starter default
  {
    planId: "starter",
    regionId: "GLOBAL",
    key: "max_tx_amount_usd",
    value: 1000,
    unit: "per_tx",
  },
  {
    planId: "starter",
    regionId: "GLOBAL",
    key: "max_tx_per_day",
    value: 100,
    unit: "per_day",
  },

  // Pro default
  {
    planId: "pro",
    regionId: "GLOBAL",
    key: "max_tx_amount_usd",
    value: 10000,
    unit: "per_tx",
  },
  {
    planId: "pro",
    regionId: "GLOBAL",
    key: "max_tx_per_day",
    value: 1000,
    unit: "per_day",
  },

  // Enterprise default
  {
    planId: "enterprise",
    regionId: "GLOBAL",
    key: "max_tx_amount_usd",
    value: 1000000,
    unit: "per_tx",
  },
  {
    planId: "enterprise",
    regionId: "GLOBAL",
    key: "max_tx_per_day",
    value: 100000,
    unit: "per_day",
  },
];
