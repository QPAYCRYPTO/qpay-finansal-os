// src/domain/policy/policy.controller.ts

import type { Request, Response, NextFunction } from "express";
import { AppError } from "../../core/errors/AppError";
import { getMerchantPolicy, saveMerchantPolicy } from "./policy.service";
import type { PolicyMode } from "./policy.types";

export async function getMerchantPolicyHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { merchantId } = req.params;

    if (!merchantId) {
      throw new AppError("MERCHANT_ID_REQUIRED", "merchantId is required");
    }

    const policy = await getMerchantPolicy(merchantId);

    return res.json({
      ok: true,
      data: policy,
    });
  } catch (err) {
    next(err);
  }
}

export async function upsertMerchantPolicyHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { merchantId } = req.params;

    if (!merchantId) {
      throw new AppError("MERCHANT_ID_REQUIRED", "merchantId is required");
    }

    const { policyMode, singleLimitAtomic, payoutChains } = req.body ?? {};

    if (!policyMode) {
      throw new AppError("POLICY_MODE_REQUIRED", "policyMode is required");
    }

    const saved = await saveMerchantPolicy(merchantId, {
      policyMode: policyMode as PolicyMode,
      singleLimitAtomic,
      payoutChains,
    });

    return res.json({
      ok: true,
      data: saved,
    });
  } catch (err) {
    next(err);
  }
}
