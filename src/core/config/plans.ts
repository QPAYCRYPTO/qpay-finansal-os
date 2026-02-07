// src/core/config/plans.ts
// Paketler ve feature matrix (bizim gelir tarafı)

export type PlanId = "starter" | "pro" | "enterprise";

export interface PlanConfig {
  id: PlanId;
  name: string;
  monthlyPriceUsd: number;
  transactionFeeBps: number; // basis points, ör: 50 = %0.50
  features: {
    maxApiKeys: number;
    maxWebhooks: number;
    hasSubscriptions: boolean;
    hasAdvancedReports: boolean;
    hasPrioritySupport: boolean;
    maxTeamMembers: number;
  };
}

export const PLANS: Record<PlanId, PlanConfig> = {
  starter: {
    id: "starter",
    name: "Starter",
    monthlyPriceUsd: 0,
    transactionFeeBps: 80,
    features: {
      maxApiKeys: 2,
      maxWebhooks: 3,
      hasSubscriptions: false,
      hasAdvancedReports: false,
      hasPrioritySupport: false,
      maxTeamMembers: 3,
    },
  },
  pro: {
    id: "pro",
    name: "Pro",
    monthlyPriceUsd: 99,
    transactionFeeBps: 50,
    features: {
      maxApiKeys: 10,
      maxWebhooks: 10,
      hasSubscriptions: true,
      hasAdvancedReports: true,
      hasPrioritySupport: true,
      maxTeamMembers: 10,
    },
  },
  enterprise: {
    id: "enterprise",
    name: "Enterprise",
    monthlyPriceUsd: 0, // custom pricing
    transactionFeeBps: 30,
    features: {
      maxApiKeys: 50,
      maxWebhooks: 50,
      hasSubscriptions: true,
      hasAdvancedReports: true,
      hasPrioritySupport: true,
      maxTeamMembers: 100,
    },
  },
};

export function getPlan(id: PlanId): PlanConfig {
  const plan = PLANS[id];
  if (!plan) {
    throw new Error(`Unknown plan id: ${id}`);
  }
  return plan;
}
