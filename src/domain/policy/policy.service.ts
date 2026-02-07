// src/domain/policy/policy.service.ts

import { AppError } from "../../core/errors/AppError";
import { findMerchantPolicy, upsertMerchantPolicy } from "./policy.model";
import type { MerchantPolicyDTO, PolicyMode, UpsertMerchantPolicyInput } from "./policy.types";

const ALLOWED_MODES: PolicyMode[] = ["STRICT", "STANDARD", "TRUSTED", "VIP"];

function assertPolicyMode(mode: string): asserts mode is PolicyMode {
  if (!ALLOWED_MODES.includes(mode as PolicyMode)) {
    throw new AppError("INVALID_POLICY_MODE", `Invalid policyMode: ${mode}`);
  }
}

function normalizeLimitAtomic(value?: string | null): string | null {
  if (value == null || value === "") return null;

  if (!/^\d+$/.test(value)) {
    throw new AppError("INVALID_LIMIT", "singleLimitAtomic must be a non-negative integer string");
  }

  return value;
}

export async function getMerchantPolicy(merchantId: string): Promise<MerchantPolicyDTO | null> {
  return findMerchantPolicy(merchantId);
}

export async function saveMerchantPolicy(
  merchantId: string,
  input: UpsertMerchantPolicyInput,
): Promise<MerchantPolicyDTO> {
  const { policyMode, singleLimitAtomic, payoutChains } = input;

  assertPolicyMode(policyMode);

  const normalizedLimit = normalizeLimitAtomic(singleLimitAtomic ?? null);

  const chains = (payoutChains ?? []).map((c) => c.trim()).filter(Boolean);

  return upsertMerchantPolicy(merchantId, {
    policyMode,
    singleLimitAtomic: normalizedLimit,
    payoutChains: chains,
  });
}
