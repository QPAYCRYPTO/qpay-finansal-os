// src/domain/policy/policy.types.ts

export type PolicyMode = "STRICT" | "STANDARD" | "TRUSTED" | "VIP";

export interface MerchantPolicyDTO {
  merchantId: string;
  policyMode: PolicyMode;
  singleLimitAtomic: string | null;
  payoutChains: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface UpsertMerchantPolicyInput {
  policyMode: PolicyMode;
  singleLimitAtomic?: string | null;
  payoutChains?: string[];
}
