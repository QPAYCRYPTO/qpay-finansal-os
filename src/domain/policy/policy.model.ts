// src/domain/policy/policy.model.ts

import { prisma } from "../../core/db/prismaClient";
import type { PolicyMode, MerchantPolicyDTO, UpsertMerchantPolicyInput } from "./policy.types";

function mapToDTO(row: any): MerchantPolicyDTO {
  return {
    merchantId: row.merchantId,
    policyMode: row.policyMode as PolicyMode,
    singleLimitAtomic: row.singleLimitAtomic ? row.singleLimitAtomic.toString() : null,
    payoutChains: row.payoutChains ?? [],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function findMerchantPolicy(merchantId: string): Promise<MerchantPolicyDTO | null> {
  const row = await prisma.merchantPolicy.findUnique({
    where: { merchantId },
  });

  return row ? mapToDTO(row) : null;
}

export async function upsertMerchantPolicy(
  merchantId: string,
  input: UpsertMerchantPolicyInput,
): Promise<MerchantPolicyDTO> {
  const { policyMode, singleLimitAtomic, payoutChains } = input;

  const row = await prisma.merchantPolicy.upsert({
    where: { merchantId },
    create: {
      merchantId,
      policyMode,
      singleLimitAtomic: singleLimitAtomic ? BigInt(singleLimitAtomic) : null,
      payoutChains: payoutChains ?? [],
    },
    update: {
      policyMode,
      singleLimitAtomic: singleLimitAtomic ? BigInt(singleLimitAtomic) : null,
      payoutChains: payoutChains ?? [],
    },
  });

  return mapToDTO(row);
}
