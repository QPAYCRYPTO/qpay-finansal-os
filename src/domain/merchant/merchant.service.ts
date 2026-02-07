// src/domain/merchant/merchant.service.ts

import { Prisma, Merchant, MerchantSettings, MerchantUser } from "@prisma/client";
import { prisma } from "../../core/db/prismaClient";

/**
 * Merchant onboarding + config domain servisleri
 *
 * Notlar:
 * - Prisma şemasına yeni model eklemiyoruz.
 * - merchantConfig verisini MerchantSettings.features JSON içinde tutuyoruz.
 * - Region seçimi regionCode üzerinden yapılabiliyor (opsiyonel).
 * - Status/language/tier alanlarında Prisma default değerlerini bozmuyoruz;
 *   sadece override istenirse input'tan geçiyoruz.
 */

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

export interface MerchantConfigInput {
  autoApproveWithdrawals?: boolean;
  /**
   * BigInt string veya gerçek BigInt olarak gelebilir.
   * DB'ye JSON içinde string olarak yazılacak.
   */
  withdrawalLimitAtomic?: bigint | string | null;
  /**
   * İzin verilen payout chain kodları (BSC, TRON, ETH, BTC vs.)
   */
  payoutChains?: string[];
}

export interface MerchantConfig {
  autoApproveWithdrawals: boolean;
  /**
   * String BigInt veya null (JSON storage için).
   */
  withdrawalLimitAtomic: string | null;
  payoutChains: string[];
}

export interface CreateMerchantInput {
  name: string;
  email?: string | null;

  /**
   * Region code üzerinden lookup (UAE, KSA, TR, BR, EU, SG, HK, QA).
   * İsteğe bağlı; belirtilmezse region boş kalır.
   */
  regionCode?: string | null;

  /**
   * "en", "tr", "ar", "pt" gibi language kodları.
   * Boş bırakılırsa Prisma default ("en") devreye girer.
   */
  language?: string | null;

  /**
   * "starter", "pro", "enterprise" vb.
   * Boş bırakılırsa Prisma default ("starter") devreye girer.
   */
  tier?: string | null;

  /**
   * İsteğe bağlı planId (Prisma Plan modeline bağlı).
   */
  planId?: string | null;

  /**
   * İlk MerchantUser (owner) için email zorunlu.
   */
  ownerEmail: string;

  /**
   * Owner rolü override edilebilir, default "owner".
   */
  ownerRole?: string;

  /**
   * İlk konfigürasyon (autoApprove, limits, payoutChains).
   * Boş bırakılırsa default config atanır.
   */
  config?: MerchantConfigInput;
}

export interface CreateMerchantResult {
  merchant: Merchant;
  ownerUser: MerchantUser;
  settings: MerchantSettings;
}

export interface UpdateMerchantConfigInput extends MerchantConfigInput {}

/* -------------------------------------------------------------------------- */
/*  Default helpers                                                           */
/* -------------------------------------------------------------------------- */

const DEFAULT_MERCHANT_CONFIG: MerchantConfig = {
  autoApproveWithdrawals: false,
  withdrawalLimitAtomic: null,
  payoutChains: [],
};

function normalizeConfigInput(
  input?: MerchantConfigInput
): MerchantConfig {
  const base = { ...DEFAULT_MERCHANT_CONFIG };

  if (!input) return base;

  if (typeof input.autoApproveWithdrawals === "boolean") {
    base.autoApproveWithdrawals = input.autoApproveWithdrawals;
  }

  if (typeof input.withdrawalLimitAtomic !== "undefined") {
    if (
      typeof input.withdrawalLimitAtomic === "string" ||
      typeof input.withdrawalLimitAtomic === "number"
    ) {
      base.withdrawalLimitAtomic = String(input.withdrawalLimitAtomic);
    } else if (typeof input.withdrawalLimitAtomic === "bigint") {
      base.withdrawalLimitAtomic = input.withdrawalLimitAtomic.toString();
    } else {
      base.withdrawalLimitAtomic = null;
    }
  }

  if (Array.isArray(input.payoutChains)) {
    // String array'e normalize et
    base.payoutChains = input.payoutChains.map((c) => String(c));
  }

  return base;
}

function extractMerchantConfigFromFeatures(
  features: Prisma.JsonValue | null | undefined
): MerchantConfig {
  const defaultConfig: MerchantConfig = { ...DEFAULT_MERCHANT_CONFIG };

  if (!features || typeof features !== "object") {
    return defaultConfig;
  }

  const obj = features as any;
  const raw = obj.merchantConfig ?? obj.merchant_config ?? obj.merchant; // esneklik

  if (!raw || typeof raw !== "object") {
    return defaultConfig;
  }

  const cfg: any = raw;
  const result: MerchantConfig = { ...defaultConfig };

  if (typeof cfg.autoApproveWithdrawals === "boolean") {
    result.autoApproveWithdrawals = cfg.autoApproveWithdrawals;
  }

  if (typeof cfg.withdrawalLimitAtomic === "string") {
    result.withdrawalLimitAtomic = cfg.withdrawalLimitAtomic;
  } else if (typeof cfg.withdrawalLimitAtomic === "number") {
    result.withdrawalLimitAtomic = String(cfg.withdrawalLimitAtomic);
  } else {
    result.withdrawalLimitAtomic = null;
  }

  if (Array.isArray(cfg.payoutChains)) {
    result.payoutChains = cfg.payoutChains.map((c: any) => String(c));
  }

  return result;
}

/* -------------------------------------------------------------------------- */
/*  Merchant Service                                                          */
/* -------------------------------------------------------------------------- */

/**
 * Admin OS üzerinden merchant + ownerUser + settings oluşturma.
 *
 * Not:
 * - Region, regionCode ile bulunur; bulunamazsa regionId boş kalır (hataya düşürmüyoruz).
 * - Status/language/tier gibi alanlarda Prisma default'larını bozmamaya çalışıyoruz.
 */
export async function createMerchant(
  input: CreateMerchantInput
): Promise<CreateMerchantResult> {
  const {
    name,
    email,
    regionCode,
    language,
    tier,
    planId,
    ownerEmail,
    ownerRole = "owner",
    config,
  } = input;

  if (!name?.trim()) {
    throw new Error("Merchant name is required");
  }

  if (!ownerEmail?.trim()) {
    throw new Error("Owner email is required");
  }

  const merchantConfig = normalizeConfigInput(config);

  const result = await prisma.$transaction(async (tx) => {
    // Region lookup (opsiyonel)
    let region = null as { id: string } | null;
    if (regionCode) {
      region = await tx.region.findUnique({
        where: { code: regionCode },
        select: { id: true },
      });
      // Region bulunamazsa şu an için sadece loglanabilir; burada hata fırlatmak istemiyorsan
      // try/catch içinde admin.controller tarafında handle edebilirsin.
    }

    // Merchant create
    const merchant = await tx.merchant.create({
      data: {
        name,
        email: email ?? null,
        regionId: region?.id ?? null,
        // Prisma default'larını bozmamak için sadece dolu gelen değerleri geçiyoruz.
        ...(language ? { language } : {}),
        ...(tier ? { tier } : {}),
        ...(planId ? { planId } : {}),
      },
    });

    // İlk MerchantUser (owner)
    const ownerUser = await tx.merchantUser.create({
      data: {
        merchantId: merchant.id,
        email: ownerEmail,
        role: ownerRole,
      },
    });

    // MerchantSettings + merchantConfig (JSON)
    const settings = await tx.merchantSettings.create({
      data: {
        merchantId: merchant.id,
        regionId: region?.id ?? null,
        // language, timezone gibi alanlar için Prisma default'ları var, o yüzden göndermesek de olur.
        features: {
          merchantConfig,
        } as Prisma.JsonObject,
      },
    });

    return { merchant, ownerUser, settings };
  });

  return result;
}

/**
 * Tek bir merchant'ı id üzerinden getirir.
 * Admin OS / Merchant OS tarafından ortak kullanılabilir.
 */
export async function getMerchantById(id: string): Promise<Merchant | null> {
  if (!id) return null;
  return prisma.merchant.findUnique({
    where: { id },
  });
}

/**
 * Merchant + MerchantSettings birlikte okunur.
 * Admin panelde detay sayfası için faydalı.
 */
export async function getMerchantWithSettingsById(merchantId: string) {
  if (!merchantId) return null;

  return prisma.merchant.findUnique({
    where: { id: merchantId },
    include: {
      settings: true,
    },
  });
}

/* -------------------------------------------------------------------------- */
/*  Merchant Config (read / update)                                           */
/* -------------------------------------------------------------------------- */

/**
 * MerchantConfig değerlerini (JSON içinden) domain-friendly forma çevirir.
 */
export async function getMerchantConfig(
  merchantId: string
): Promise<MerchantConfig> {
  if (!merchantId) {
    throw new Error("merchantId is required");
  }

  const settings = await prisma.merchantSettings.findUnique({
    where: { merchantId },
    select: { features: true },
  });

  if (!settings) {
    // Settings henüz oluşturulmamışsa default config dön.
    return { ...DEFAULT_MERCHANT_CONFIG };
  }

  return extractMerchantConfigFromFeatures(settings.features);
}

/**
 * MerchantConfig güncelleme.
 * Var olan config ile merge eder ve JSON içinde saklar.
 */
export async function updateMerchantConfig(
  merchantId: string,
  patch: UpdateMerchantConfigInput
): Promise<MerchantConfig> {
  if (!merchantId) {
    throw new Error("merchantId is required");
  }

  // Mevcut settings + features okunur
  const existingSettings = await prisma.merchantSettings.findUnique({
    where: { merchantId },
    select: { id: true, features: true },
  });

  const currentConfig = extractMerchantConfigFromFeatures(
    existingSettings?.features
  );
  const nextConfig = normalizeConfigInput({
    ...currentConfig,
    ...patch,
  });

  if (!existingSettings) {
    // Settings yoksa create
    await prisma.merchantSettings.create({
      data: {
        merchantId,
        features: {
          merchantConfig: nextConfig,
        } as Prisma.JsonObject,
      },
    });
  } else {
    // Settings varsa update
    const currentFeatures =
      (existingSettings.features as Prisma.JsonObject | null) ?? {};
    const updatedFeatures: Prisma.JsonObject = {
      ...currentFeatures,
      merchantConfig: nextConfig,
    };

    await prisma.merchantSettings.update({
      where: { merchantId },
      data: {
        features: updatedFeatures,
      },
    });
  }

  return nextConfig;
}
