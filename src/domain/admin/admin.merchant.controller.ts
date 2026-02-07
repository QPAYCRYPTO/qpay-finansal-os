// src/domain/admin/admin.merchant.controller.ts

import { Request, Response, NextFunction } from "express";
import { prisma } from "../../core/db/prismaClient";
import {
  createMerchant,
  getMerchantById,
  getMerchantWithSettingsById,
  getMerchantConfig,
  updateMerchantConfig,
  CreateMerchantInput,
} from "../merchant/merchant.service";

/**
 * Admin → Merchant onboarding & config controller
 *
 * Notlar:
 * - İş mantığının çekirdeği merchant.service.ts içinde.
 * - Burada sadece HTTP IO, validation ve service çağrıları var.
 * - Rota bağlama işini admin.routes.ts içinde yapacağız.
 */

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

function mapCreateMerchantBody(body: any): CreateMerchantInput {
  if (!body) {
    throw new Error("Request body is required");
  }

  const {
    name,
    email,
    regionCode,
    language,
    tier,
    planId,
    ownerEmail,
    ownerRole,
    config,
  } = body;

  if (!name || typeof name !== "string" || !name.trim()) {
    throw new Error("Field 'name' is required");
  }

  if (!ownerEmail || typeof ownerEmail !== "string" || !ownerEmail.trim()) {
    throw new Error("Field 'ownerEmail' is required");
  }

  return {
    name: name.trim(),
    email: email ?? null,
    regionCode: regionCode ?? null,
    language: language ?? null,
    tier: tier ?? null,
    planId: planId ?? null,
    ownerEmail: ownerEmail.trim(),
    ownerRole: ownerRole || "owner",
    config: config || undefined,
  };
}

/* -------------------------------------------------------------------------- */
/*  Handlers: Merchant List / Detail                                          */
/* -------------------------------------------------------------------------- */

/**
 * GET /api/admin/merchants
 *
 * Basit merchant listesi.
 * İleride filtre/pagination eklenebilir.
 */
export async function adminListMerchantsHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { q, regionCode, status, tier, take, skip } = req.query;

    const where: any = {};

    if (q && typeof q === "string" && q.trim()) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ];
    }

    if (regionCode && typeof regionCode === "string") {
      where.region = { code: regionCode };
    }

    if (status && typeof status === "string") {
      where.status = status;
    }

    if (tier && typeof tier === "string") {
      where.tier = tier;
    }

    const takeNum =
      typeof take === "string" ? Math.min(parseInt(take, 10) || 20, 100) : 20;
    const skipNum = typeof skip === "string" ? parseInt(skip, 10) || 0 : 0;

    const [items, total] = await Promise.all([
      prisma.merchant.findMany({
        where,
        skip: skipNum,
        take: takeNum,
        orderBy: { createdAt: "desc" },
        include: {
          region: true,
          plan: true,
        },
      }),
      prisma.merchant.count({ where }),
    ]);

    res.json({
      ok: true,
      data: {
        items,
        pagination: {
          total,
          take: takeNum,
          skip: skipNum,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/merchants/:merchantId
 *
 * Tek merchant detay + settings (config vs.).
 */
export async function adminGetMerchantDetailHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { merchantId } = req.params;

    if (!merchantId) {
      throw new Error("Param 'merchantId' is required");
    }

    const merchant = await getMerchantWithSettingsById(merchantId);

    if (!merchant) {
      return res.status(404).json({
        ok: false,
        error: { message: "Merchant not found" },
      });
    }

    res.json({
      ok: true,
      data: merchant,
    });
  } catch (err) {
    next(err);
  }
}

/* -------------------------------------------------------------------------- */
/*  Handlers: Merchant Create (Onboarding)                                    */
/* -------------------------------------------------------------------------- */

/**
 * POST /api/admin/merchants
 *
 * Yeni merchant + owner user + default settings oluşturur.
 */
export async function adminCreateMerchantHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const input = mapCreateMerchantBody(req.body);
    const result = await createMerchant(input);

    res.status(201).json({
      ok: true,
      data: {
        merchant: result.merchant,
        ownerUser: result.ownerUser,
        settings: result.settings,
      },
    });
  } catch (err) {
    next(err);
  }
}

/* -------------------------------------------------------------------------- */
/*  Handlers: Merchant Config (read / update)                                 */
/* -------------------------------------------------------------------------- */

/**
 * GET /api/admin/merchants/:merchantId/config
 *
 * MerchantConfig (autoApprove, withdrawal limits, payoutChains) döner.
 */
export async function adminGetMerchantConfigHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { merchantId } = req.params;

    if (!merchantId) {
      throw new Error("Param 'merchantId' is required");
    }

    // Önce merchant var mı kontrol et (hata kodu için daha anlaşılır)
    const merchant = await getMerchantById(merchantId);
    if (!merchant) {
      return res.status(404).json({
        ok: false,
        error: { message: "Merchant not found" },
      });
    }

    const config = await getMerchantConfig(merchantId);

    res.json({
      ok: true,
      data: config,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/merchants/:merchantId/config
 *
 * MerchantConfig günceller. Gönderilmeyen alanlar mevcut config ile merge edilir.
 */
export async function adminUpdateMerchantConfigHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { merchantId } = req.params;

    if (!merchantId) {
      throw new Error("Param 'merchantId' is required");
    }

    const merchant = await getMerchantById(merchantId);
    if (!merchant) {
      return res.status(404).json({
        ok: false,
        error: { message: "Merchant not found" },
      });
    }

    const patch = req.body || {};
    const nextConfig = await updateMerchantConfig(merchantId, patch);

    res.json({
      ok: true,
      data: nextConfig,
    });
  } catch (err) {
    next(err);
  }
}
